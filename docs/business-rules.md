# Business Stock Management System - Business Rules & Workflows

## 1. The Core Inventory Rule: Double-Entry Auditable Stock Ledger

### 1.1 Non-Negotiable Axiom
> **Inventory is never an arbitrary number updated in isolation.**
> **Every change in stock must stem from an atomic, auditable Stock Movement.**

At any point in time, the following identity must hold true:
$$\text{Current Stock for Product } p = \sum_{m \in \text{Movements}(p)} m.\text{quantity}$$

The `stocks` table acts as a high-performance materialization of this sum to support ultra-fast catalog queries and POS transactions. When any stock-changing event occurs, it executes within an `@Transactional` boundary:
1. Acquire a pessimistic write lock on the target product row:
   ```java
   @Lock(LockModeType.PESSIMISTIC_WRITE)
   @Query("SELECT s FROM Stock s WHERE s.product.id = :productId")
   Optional<Stock> findByProductIdForUpdate(@Param("productId") Long productId);
   ```
2. Verify available stock if the operation is a deduction (`quantity < 0`). If $\text{currentStock} + \text{delta} < 0$, abort with `InsufficientStockException`.
3. Read `balance_before = stock.getQuantity()`.
4. Calculate `balance_after = balance_before + delta`.
5. Update `stock.setQuantity(balance_after)`.
6. Insert immutable row into `stock_movements` recording `(product_id, movement_type, delta, balance_before, balance_after, unit_cost, reference_type, reference_id, reference_number, user)`.

---

## 2. Stock Movement Types Matrix

| Movement Type | Delta Sign | Description | Originating Document |
| :--- | :---: | :--- | :--- |
| `OPENING_STOCK` | `+` | Initial inventory recorded upon product creation or system onboarding | Product Creation / Master Setup |
| `PURCHASE` | `+` | Goods Received Note (GRN) confirmed from vendor | Purchase Order Received (`PO-xxxx`) |
| `SALE` | `-` | Stock consumed and sold to customer | POS / Sales Invoice (`INV-xxxx`) |
| `SALES_RETURN` | `+` | Goods returned by customer inspected as restockable | Approved Sales Return (`SR-xxxx`) |
| `PURCHASE_RETURN`| `-` | Defective goods dispatched back to vendor | Approved Purchase Return (`PR-xxxx`)|
| `ADJUSTMENT_IN` | `+` | Inventory surplus discovered during physical audit | Stock Adjustment (`ADJ-xxxx`) |
| `ADJUSTMENT_OUT`| `-` | Inventory shrinkage / unexplained variance | Stock Adjustment (`ADJ-xxxx`) |
| `DAMAGE` | `-` | Broken, expired, or degraded stock written off | Damage Write-Off (`DMG-xxxx`) |
| `TRANSFER_IN` | `+` | Inter-branch or inter-warehouse intake | Stock Transfer Note (`TR-xxxx`) |
| `TRANSFER_OUT` | `-` | Stock dispatched to another branch | Stock Transfer Note (`TR-xxxx`) |

---

## 3. Procurement Workflow (Purchase Order to Payment)

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Purchase Created
    DRAFT --> ORDERED : PO Approved & Sent to Supplier
    ORDERED --> RECEIVED : Goods Physically Received (GRN)
    ORDERED --> CANCELLED : Cancelled before dispatch
    DRAFT --> CANCELLED : Discarded Draft

    state RECEIVED {
        [*] --> UpdateStockAndLedger : Atomic Transaction
        UpdateStockAndLedger --> MovementCreated : StockMovement (PURCHASE, +qty)
        MovementCreated --> StockIncremented : Stock.quantity += qty
        StockIncremented --> SupplierPayableIncreased : Supplier.current_balance += grand_total
    }

    RECEIVED --> UNPAID : Bill Created
    UNPAID --> PARTIAL : Partial Payment Outflow
    PARTIAL --> PAID : Remaining Balance Paid
    UNPAID --> PAID : Full Payment Outflow
    PAID --> [*]
```

### Business Rules for Purchases:
1. A Purchase in `DRAFT` or `ORDERED` status does not affect inventory levels or supplier ledger.
2. Changing status from `ORDERED` to `RECEIVED` triggers the atomic stock addition and updates the weighted average cost:
   $$\text{New Avg Cost} = \frac{(\text{Current Qty} \times \text{Current Avg Cost}) + (\text{Received Qty} \times \text{Unit Cost})}{\text{Current Qty} + \text{Received Qty}}$$
3. Supplier's accounts payable balance increases immediately upon receiving goods.
4. Each payment logged against the purchase generates a `Payment` record and deducts the amount from `Supplier.current_balance`.

---

## 4. Sales & POS Workflow (Order to Settlement)

```mermaid
stateDiagram-v2
    [*] --> CartBuilding : Cashier scans barcode / adds items
    CartBuilding --> CheckAvailability : Validate Real-time Stock
    CheckAvailability --> InsufficientStock : Qty > Available Stock
    InsufficientStock --> CartBuilding : Adjust Qty or Alert
    CheckAvailability --> Available : Qty <= Available Stock
    Available --> SettlePayment : Process Cash / Card / Transfer / Credit

    state SettlePayment {
        [*] --> AtomicDeduction
        AtomicDeduction --> StockMovementOut : StockMovement (SALE, -qty)
        StockMovementOut --> DecrementStock : Stock.quantity -= qty
        DecrementStock --> GenerateInvoice : Assign INV-YYYYMM-XXXX
        GenerateInvoice --> SettleLedger : If on credit, Customer.balance += due
    }

    SettlePayment --> COMPLETED : Invoiced & Dispatched
    COMPLETED --> [*]
```

### Business Rules for Sales:
1. POS transactions auto-commit to `COMPLETED` when paid, generating immediate stock movements.
2. Draft invoices can reserve stock or hold stock for a maximum configurable timeout.
3. If selling on customer credit:
   - Check if $\text{Customer.current\_balance} + \text{Invoice.grand\_total} \le \text{Customer.credit\_limit}$.
   - If exceeded, block invoice creation unless authorized by an `ADMIN` override.
4. Each sale item snapshots the `cost_price_at_sale` from the current product weighted cost to ensure exact profit and loss reporting even if future costs fluctuate.

---

## 5. Return Workflows

### 5.1 Sales Return (Customer Return)
- Customer presents invoice reference `INV-xxxx`.
- Reason recorded: Defective, Wrong Item, Customer Regret.
- **Disposition Choice**:
  - `RESTOCK`: Inspected item is in resale condition $\rightarrow$ Triggers `StockMovement(SALES_RETURN, +qty)` back into inventory.
  - `SCRAP / DAMAGED`: Item cannot be resold $\rightarrow$ Does **not** re-enter active stock; logged directly as loss.
- **Refund Settlement**:
  - Cash refund / Card reversal (Payment Outflow), OR
  - Customer Credit Note (reduces `Customer.current_balance`).

### 5.2 Purchase Return (Supplier Return)
- Originates from a `RECEIVED` purchase order.
- Generates a **Debit Note**.
- Always deducts inventory: Triggers `StockMovement(PURCHASE_RETURN, -qty)`.
- Reduces the supplier payable balance: $\text{Supplier.current\_balance} \mathrel{-}= \text{Return Amount}$.

---

## 6. Financial Management & Expenses

### 6.1 Payment Allocation Strategy
- Payments can be tied directly to a single invoice/bill or left as advance credits on customer/supplier accounts.
- Overpayment is rejected: Payment amount cannot exceed the remaining due balance of the referenced document.

### 6.2 Expense Workflow
- Categories: Rent, Utilities, Salary, Logistics, Office Supplies, Maintenance.
- Status: `PENDING_APPROVAL` (if threshold exceeds $X) $\rightarrow$ `APPROVED` $\rightarrow$ `PAID`.
- Impact: Decreases net profit on the Profit & Loss statement without altering inventory ledger.

---

## 7. Role-Based Access Control (RBAC) Matrix

| Module / Permission | SUPER_ADMIN | ADMIN | MANAGER | CASHIER | INVENTORY_OFFICER | ACCOUNTANT |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **User & Role Admin** | Full | Full | Read-Only | Denied | Denied | Denied |
| **Product CRUD** | Full | Full | Full | Read-Only | Full | Read-Only |
| **Stock Adjustments** | Full | Full | Full | Denied | Create (Needs Approval)| Denied |
| **View Cost Price** | Yes | Yes | Yes | No | No | Yes |
| **Sales & POS** | Full | Full | Full | Create/View | Read-Only | Read-Only |
| **Void / Cancel Sale** | Yes | Yes | Yes | Denied | Denied | Denied |
| **Purchases (PO)** | Full | Full | Full | Denied | Create/Receive | Read-Only |
| **Payments & Finance** | Full | Full | Full | Settle POS | Denied | Full |
| **Expense Management** | Full | Full | Full | Denied | Denied | Full |
| **Reports (P&L, Tax)** | Full | Full | Full | Denied | Denied | Full |
| **Stock Movement Log** | Full | Full | Full | Denied | Full | Read-Only |
| **Audit Logs** | Full | Full | Read-Only | Denied | Denied | Read-Only |
