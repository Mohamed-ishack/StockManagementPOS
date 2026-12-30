# Business Stock Management System - REST API Specification

## 1. API Architecture & Standards

- **Base URL**: `/api/v1`
- **Protocol**: HTTPS / JSON (`application/json`)
- **Authentication**: Bearer JWT in header (`Authorization: Bearer <token>`)
- **Date/Time Standard**: ISO-8601 (`YYYY-MM-DD` for dates, `YYYY-MM-DDTHH:mm:ss.SSSZ` for timestamps)
- **Monetary Values**: Formatted as JSON numbers or two-decimal strings (`"1250.50"`) mapped to Java `BigDecimal`

---

## 2. Standard Request & Response Envelopes

### 2.1 Success Response (`ApiResponse<T>`)
```json
{
  "success": true,
  "message": "Resource retrieved successfully",
  "data": { ... },
  "timestamp": "2026-10-12T13:25:00.000Z"
}
```

### 2.2 Paginated Response (`PageResponse<T>`)
```json
{
  "success": true,
  "data": [ ... ],
  "pagination": {
    "page": 0,
    "size": 20,
    "totalElements": 154,
    "totalPages": 8,
    "isFirst": true,
    "isLast": false
  },
  "timestamp": "2026-10-12T13:25:00.000Z"
}
```

### 2.3 Error Response (`ErrorResponse`)
```json
{
  "success": false,
  "errorCode": "INSUFFICIENT_STOCK",
  "message": "Requested 10 units for SKU 'PROD-001', but only 4 units are available in stock.",
  "errors": [
    {
      "field": "items[0].quantity",
      "rejectedValue": 10,
      "reason": "Exceeds available inventory"
    }
  ],
  "timestamp": "2026-10-12T13:25:00.000Z",
  "path": "/api/v1/sales"
}
```

---

## 3. Comprehensive REST Endpoint Directory

### 3.1 Authentication & Security (`/api/v1/auth`)
| Method | Endpoint | Description | Required Authority |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/login` | Authenticate with username/password, returns JWT pair | Public |
| `POST` | `/api/v1/auth/refresh` | Exchange refresh token for fresh access token | Public |
| `POST` | `/api/v1/auth/logout` | Invalidate current refresh token | Authenticated |
| `GET` | `/api/v1/auth/me` | Fetch authenticated user profile and permissions | Authenticated |

### 3.2 User & Role Management (`/api/v1/users`, `/api/v1/roles`)
| Method | Endpoint | Description | Required Authority |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/users` | List users (paginated, filtered by role/status) | `USER_VIEW` |
| `POST` | `/api/v1/users` | Create new system user | `USER_CREATE` |
| `GET` | `/api/v1/users/{id}` | Get user details | `USER_VIEW` |
| `PUT` | `/api/v1/users/{id}` | Update user details & role assignments | `USER_UPDATE` |
| `PATCH` | `/api/v1/users/{id}/status` | Toggle user active/inactive status | `USER_UPDATE` |
| `GET` | `/api/v1/roles` | List all system roles | `ROLE_VIEW` |
| `POST` | `/api/v1/roles` | Create custom role with permissions | `ROLE_CREATE` |
| `GET` | `/api/v1/permissions` | List all available permission nodes | `ROLE_VIEW` |

### 3.3 Dashboard KPIs (`/api/v1/dashboard`)
| Method | Endpoint | Description | Required Authority |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/dashboard/summary` | Top-level KPI counts (today sales, month revenue, low stock count, receivables) | `DASHBOARD_VIEW` |
| `GET` | `/api/v1/dashboard/sales-trend` | Daily/weekly revenue and cost trend for Recharts | `DASHBOARD_VIEW` |
| `GET` | `/api/v1/dashboard/top-products`| Top 10 best-selling products by volume/revenue | `DASHBOARD_VIEW` |
| `GET` | `/api/v1/dashboard/low-stock` | Urgent low-stock products alerts | `DASHBOARD_VIEW` |

### 3.4 Product Catalog (`/api/v1/products`, `/categories`, `/brands`, `/uom`)
| Method | Endpoint | Description | Required Authority |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/products` | Paginated product list with search/filter | `PRODUCT_VIEW` |
| `GET` | `/api/v1/products/{id}` | Get product details including live stock | `PRODUCT_VIEW` |
| `GET` | `/api/v1/products/barcode/{code}` | Fast POS lookup by barcode or SKU | `PRODUCT_VIEW` |
| `POST` | `/api/v1/products` | Create product (auto-initializes opening stock) | `PRODUCT_CREATE` |
| `PUT` | `/api/v1/products/{id}` | Update product details | `PRODUCT_UPDATE` |
| `DELETE` | `/api/v1/products/{id}` | Deactivate / Soft-delete product | `PRODUCT_DELETE` |
| `GET` | `/api/v1/categories` | List categories hierarchy tree | `PRODUCT_VIEW` |
| `POST` | `/api/v1/categories` | Create category | `CATEGORY_CREATE` |
| `GET` | `/api/v1/brands` | List brands | `PRODUCT_VIEW` |
| `POST` | `/api/v1/brands` | Create brand | `BRAND_CREATE` |
| `GET` | `/api/v1/uom` | List Units of Measure | `PRODUCT_VIEW` |

### 3.5 Stock & Movement Ledger (`/api/v1/stocks`, `/api/v1/stock-movements`)
| Method | Endpoint | Description | Required Authority |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/stocks` | Current stock balances, valuation, alert status | `STOCK_VIEW` |
| `GET` | `/api/v1/stocks/{productId}` | Single product stock breakdown | `STOCK_VIEW` |
| `GET` | `/api/v1/stock-movements` | Paginated immutable movement ledger | `STOCK_MOVEMENT_VIEW` |
| `POST` | `/api/v1/stocks/adjustments` | Perform stock count adjustment (In/Out/Damage) | `STOCK_ADJUST` |

### 3.6 Business Partners (`/api/v1/suppliers`, `/api/v1/customers`)
| Method | Endpoint | Description | Required Authority |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/suppliers` | List suppliers with current balances | `SUPPLIER_VIEW` |
| `POST` | `/api/v1/suppliers` | Create supplier | `SUPPLIER_CREATE` |
| `GET` | `/api/v1/suppliers/{id}/statement` | Supplier transaction statement & payables | `SUPPLIER_VIEW` |
| `GET` | `/api/v1/customers` | List customers with credit limits & dues | `CUSTOMER_VIEW` |
| `POST` | `/api/v1/customers` | Create customer | `CUSTOMER_CREATE` |
| `GET` | `/api/v1/customers/{id}/statement` | Customer ledger statement & invoices | `CUSTOMER_VIEW` |

### 3.7 Procurement / Purchases (`/api/v1/purchases`)
| Method | Endpoint | Description | Required Authority |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/purchases` | Paginated purchase orders list | `PURCHASE_VIEW` |
| `POST` | `/api/v1/purchases` | Create purchase order (DRAFT / ORDERED) | `PURCHASE_CREATE` |
| `GET` | `/api/v1/purchases/{id}` | Purchase order details with line items | `PURCHASE_VIEW` |
| `PUT` | `/api/v1/purchases/{id}` | Update draft purchase | `PURCHASE_UPDATE` |
| `POST` | `/api/v1/purchases/{id}/receive` | Confirm goods receipt (Increments stock!) | `PURCHASE_RECEIVE` |
| `POST` | `/api/v1/purchases/{id}/cancel` | Cancel purchase order | `PURCHASE_CANCEL` |

### 3.8 Sales & POS (`/api/v1/sales`)
| Method | Endpoint | Description | Required Authority |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/sales` | Paginated sales invoices list | `SALE_VIEW` |
| `POST` | `/api/v1/sales` | Create sale / POS checkout (Decrements stock!) | `SALE_CREATE` |
| `GET` | `/api/v1/sales/{id}` | Sale invoice details | `SALE_VIEW` |
| `POST` | `/api/v1/sales/{id}/void` | Void sale invoice (Restores stock if authorized) | `SALE_VOID` |

### 3.9 Returns (`/api/v1/sales-returns`, `/api/v1/purchase-returns`)
| Method | Endpoint | Description | Required Authority |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/sales-returns` | List sales return requests | `RETURN_VIEW` |
| `POST` | `/api/v1/sales-returns` | Process sales return (Restock vs Scrap) | `RETURN_CREATE` |
| `GET` | `/api/v1/purchase-returns` | List purchase return debit notes | `RETURN_VIEW` |
| `POST` | `/api/v1/purchase-returns` | Process supplier purchase return | `RETURN_CREATE` |

### 3.10 Payments & Financials (`/api/v1/payments`, `/api/v1/expenses`)
| Method | Endpoint | Description | Required Authority |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/payments` | List payment ledger transactions | `PAYMENT_VIEW` |
| `POST` | `/api/v1/payments` | Record payment for sale invoice or purchase bill | `PAYMENT_CREATE` |
| `GET` | `/api/v1/expenses` | List expense records | `EXPENSE_VIEW` |
| `POST` | `/api/v1/expenses` | Record operational expense | `EXPENSE_CREATE` |
| `GET` | `/api/v1/expense-categories` | List expense categories | `EXPENSE_VIEW` |
| `POST` | `/api/v1/expense-categories` | Create expense category | `EXPENSE_CREATE` |

### 3.11 Reports & Documents (`/api/v1/reports`)
| Method | Endpoint | Description | Format |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/reports/sales/summary` | Sales summary by date range | JSON |
| `GET` | `/api/v1/reports/sales/invoice/{id}/pdf` | JasperReports sales invoice PDF | PDF |
| `GET` | `/api/v1/reports/pos/receipt/{id}/pdf` | 80mm thermal receipt PDF | PDF |
| `GET` | `/api/v1/reports/inventory/valuation` | Inventory valuation (FIFO / Weighted Avg) | JSON |
| `GET` | `/api/v1/reports/inventory/export-excel`| Apache POI streaming stock spreadsheet | XLSX |
| `GET` | `/api/v1/reports/financial/profit-loss` | P&L statement (Revenue - COGS - Expenses) | JSON |

### 3.12 Audit Logs & Settings (`/api/v1/audit-logs`, `/api/v1/settings`)
| Method | Endpoint | Description | Required Authority |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/audit-logs` | Filterable system activity audit trail | `AUDIT_VIEW` |
| `GET` | `/api/v1/settings` | Get company & business configuration | `SETTINGS_VIEW` |
| `PUT` | `/api/v1/settings` | Update company details, VAT, currency | `SETTINGS_UPDATE` |
