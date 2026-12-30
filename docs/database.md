# Business Stock Management System - Database Design & Data Dictionary

## 1. Overview & Principles

The database design strictly enforces enterprise inventory and accounting standards:
- **No Direct Mutation of Balance Without History**: Stock levels are audited through the immutable `stock_movements` ledger.
- **Monetary & Measurement Integrity**:
  - Currency: `DECIMAL(15,2)` prevents floating-point rounding errors.
  - Stock Quantities: `DECIMAL(15,3)` accommodates both integer units and fractional items (kg, meters, liters).
  - Purchase Prices / Unit Costs: `DECIMAL(15,4)` maintains accuracy during multi-tiered tax/discount and weighted cost calculations.
- **Audit Logging**: Every entity inherits `createdAt` and `updatedAt` timestamps populated via Spring Data JPA Auditing (`@EntityListeners(AuditingEntityListener.class)`).
- **Relational Integrity**: Foreign keys enforce referential boundaries; lazy loading (`FetchType.LAZY`) prevents N+1 query amplification and unwanted recursive serialization.

---

## 2. Table Summary & Generated Schema (MySQL 8.0)

| Table Name | Primary Purpose | Key Indexes & Constraints |
| :--- | :--- | :--- |
| `users` | System user credentials & status | `username` (UNIQUE), `email` (UNIQUE) |
| `roles` | Role-based permission groups | `name` (UNIQUE) |
| `permissions` | Action and module authorities | `name` (UNIQUE), `module` |
| `user_roles` | Junction: User to Role assignments | Composite PK `(user_id, role_id)` |
| `role_permissions` | Junction: Role to Permission mappings | Composite PK `(role_id, permission_id)` |
| `categories` | Category classification tree | `name` (UNIQUE), `parent_id` (Self-referencing FK) |
| `brands` | Product manufacturers / brands | `name` (UNIQUE) |
| `units` | Units of Measure (PCS, KG, LTR, etc.) | `name` (UNIQUE), `short_name` (UNIQUE) |
| `products` | Product catalog & pricing specifications | `sku` (UNIQUE), `barcode` (UNIQUE), `name`, `category_id`, `brand_id` |
| `suppliers` | Procurement vendors & payable tracking | `name`, `phone` |
| `customers` | Sales clients, credit limits & receivables | `name`, `phone` |
| `purchases` | Vendor purchase orders & incoming bills | `invoice_number` (UNIQUE), `supplier_id`, `purchase_date`, `status` |
| `purchase_items` | Line items belonging to a purchase | `purchase_id`, `product_id` |
| `sales` | Sales orders, POS transactions & invoices | `invoice_number` (UNIQUE), `customer_id`, `sale_date`, `status` |
| `sale_items` | Line items belonging to an invoice/sale | `sale_id`, `product_id` |
| `stock_movements` | **Immutable audit ledger of all stock changes** | `product_id`, `movement_type`, `(reference_type, reference_id)`, `created_at` |
| `sales_returns` | Customer sales return requests & credit notes | `return_number` (UNIQUE), `sale_id`, `customer_id`, `return_date` |
| `sales_return_items` | Returned items with inspection action | `sales_return_id`, `product_id`, `action` (RESTOCK, SCRAP, REPAIR) |
| `purchase_returns` | Vendor return debit notes | `return_number` (UNIQUE), `purchase_id`, `supplier_id`, `return_date` |
| `purchase_return_items`| Goods returned to supplier | `purchase_return_id`, `product_id` |
| `payments` | Settlement transactions (Inflows & Outflows) | `payment_number` (UNIQUE), `(reference_type, reference_id)`, `payment_date` |
| `expense_categories` | Overhead groupings (Rent, Utilities, etc.) | `name` (UNIQUE) |
| `expenses` | Operating expense records & vouchers | `category_id`, `expense_date` |
| `audit_logs` | Comprehensive security & mutation logs | `(entity_name, entity_id)`, `performed_by`, `performed_at` |
| `business_settings` | Single-tenant business configuration | Company details, currency, tax rates, sequence prefixes |

---

## 3. Data Dictionary Details

### 3.1 Product
- `id` (BIGINT, PK, AUTO_INCREMENT)
- `sku` (VARCHAR(60), NOT NULL, UNIQUE)
- `barcode` (VARCHAR(60), NULL, UNIQUE)
- `name` (VARCHAR(200), NOT NULL, INDEXED)
- `description` (TEXT, NULL)
- `category_id` (BIGINT, FK -> categories, NOT NULL)
- `brand_id` (BIGINT, FK -> brands, NULL)
- `unit_id` (BIGINT, FK -> units, NOT NULL)
- `purchase_price` (DECIMAL(15,4), NOT NULL)
- `selling_price` (DECIMAL(15,2), NOT NULL)
- `tax_percentage` (DECIMAL(5,2), NOT NULL)
- `minimum_stock` (DECIMAL(15,3), NOT NULL)
- `is_active` (BOOLEAN/BIT(1), NOT NULL, DEFAULT TRUE)
- `image_url` (VARCHAR(500), NULL)
- `created_at` (DATETIME(6), NOT NULL)
- `updated_at` (DATETIME(6), NOT NULL)

### 3.2 Stock Movement Ledger
- `id` (BIGINT, PK, AUTO_INCREMENT)
- `product_id` (BIGINT, FK -> products, NOT NULL, INDEXED)
- `movement_type` (ENUM: `OPENING_STOCK`, `PURCHASE`, `SALE`, `SALES_RETURN`, `PURCHASE_RETURN`, `ADJUSTMENT_IN`, `ADJUSTMENT_OUT`, `DAMAGE`, `TRANSFER_IN`, `TRANSFER_OUT`)
- `quantity` (DECIMAL(15,3), NOT NULL - Signed delta)
- `reference_type` (VARCHAR(50), NOT NULL - `PURCHASE`, `SALE`, `RETURN`, `ADJUSTMENT`)
- `reference_id` (BIGINT, NOT NULL)
- `previous_stock` (DECIMAL(15,3), NOT NULL)
- `new_stock` (DECIMAL(15,3), NOT NULL)
- `remarks` (VARCHAR(255), NULL)
- `created_by` (VARCHAR(100), NOT NULL)
- `created_at` (DATETIME(6), NOT NULL, INDEXED)
- `updated_at` (DATETIME(6), NOT NULL)

### 3.3 Purchase & PurchaseItem
- **`purchases`**:
  - `id`, `invoice_number` (UNIQUE), `supplier_id` (FK), `purchase_date`, `subtotal`, `discount`, `tax_amount`, `grand_total`, `payment_status` (`PAID`, `PARTIAL`, `PENDING`), `status` (`DRAFT`, `ORDERED`, `RECEIVED`, `CANCELLED`), timestamps.
- **`purchase_items`**:
  - `id`, `purchase_id` (FK), `product_id` (FK), `quantity` (DECIMAL(15,3)), `purchase_price` (DECIMAL(15,4)), `tax_percentage`, `discount`, `total` (DECIMAL(15,2)).

### 3.4 Sale & SaleItem
- **`sales`**:
  - `id`, `invoice_number` (UNIQUE), `customer_id` (FK), `sale_date`, `subtotal`, `discount`, `tax_amount`, `grand_total`, `payment_status` (`PAID`, `PARTIAL`, `PENDING`), `status` (`DRAFT`, `CONFIRMED`, `COMPLETED`, `VOID`), timestamps.
- **`sale_items`**:
  - `id`, `sale_id` (FK), `product_id` (FK), `quantity` (DECIMAL(15,3)), `selling_price` (DECIMAL(15,2)), `tax_percentage`, `discount`, `total` (DECIMAL(15,2)).

### 3.5 Payments
- `id`, `payment_number` (UNIQUE), `payment_method` (`CASH`, `UPI`, `CARD`, `BANK_TRANSFER`, `CREDIT`), `amount` (DECIMAL(15,2)), `payment_date`, `reference_type`, `reference_id`, `transaction_id`, `notes`, timestamps.

---

## 4. DTO Architecture

To ensure strict separation of concerns and avoid recursive JSON serialization:
- **No JPA Entity is directly returned from controllers.**
- All mutations accept strongly-typed Request DTOs with Bean Validation annotations (`@Valid`, `@NotNull`, `@Positive`, `@PositiveOrZero`, `@Size`).
- Read operations map entities into immutable, flat Response DTOs.
- Circular references (`sale.items[0].sale`) are eliminated by design.
