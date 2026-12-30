# Business Stock Management System - System Architecture & Strategy

## 1. Executive Summary & Architectural Overview

The **Business Stock Management System** is an enterprise-grade, multi-user inventory, procurement, sales, and financial tracking platform built to support high-throughput, audit-compliant business operations.

Unlike basic CRUD inventory demos, this system enforces **double-entry-style stock ledger accounting**, strict database concurrency controls (pessimistic/optimistic locking where appropriate), granular RBAC (Role-Based Access Control), transactional integrity across financial & inventory operations, and an immutable audit trail.

```mermaid
graph TD
    subgraph Client Tier
        SPA[React 18 + TypeScript + Vite SPA]
        Tailwind[Tailwind CSS + Headless UI / Lucide Icons]
        Recharts[Recharts Analytics & Dashboards]
    end

    subgraph Edge & Security
        CORS[CORS Filter & Security Headers]
        JWTAuth[Stateless JWT Authentication Filter]
    end

    subgraph Application Tier - Spring Boot 3 / Java 21
        Controller[REST Controllers - DTO Layer & Bean Validation]
        Service[Service Layer - Business Rules & Transaction Boundary]
        Security[Spring Security 6 - Method-level RBAC]
        AuditAspect[Audit Logging & Stock Movement Aspects]
    end

    subgraph Reporting Engine
        Jasper[JasperReports Engine - PDF Invoice/Receipt Generation]
        POI[Apache POI - Excel Stock & Financial Exports]
    end

    subgraph Data & Persistence Tier
        JPA[Spring Data JPA / Hibernate 6]
        Hikari[HikariCP Connection Pool]
        MySQL[(MySQL 8.0+ Enterprise Database)]
    end

    SPA -->|HTTPS REST API + JWT| CORS
    CORS --> JWTAuth
    JWTAuth --> Controller
    Controller --> Security
    Security --> Service
    Service --> AuditAspect
    Service --> Jasper
    Service --> POI
    Service --> JPA
    JPA --> Hikari
    Hikari --> MySQL
```

---

## 2. Technology Stack & Key Decisions

| Tier | Technology | Purpose & Rationale |
| :--- | :--- | :--- |
| **Frontend Runtime** | React 18, TypeScript, Vite | Blazing fast HMR, strict type safety, modular component architecture. |
| **Frontend Styling** | Tailwind CSS | Utility-first, predictable styling, zero runtime CSS overhead, accessible design tokens. |
| **Frontend State & Forms**| React Hook Form + Zod, Axios | High-performance uncontrolled form handling, client-side schema validation matching backend DTO constraints, centralized Axios interceptors for JWT token lifecycle. |
| **Frontend Visualization**| Recharts | Composable SVG-based business intelligence charts (sales trends, profit margins, stock movement frequencies). |
| **Backend Core** | Java 21 LTS, Spring Boot 3.3+ | Virtual threads (Project Loom) capability, strong type safety, mature enterprise ecosystem, LTS stability. |
| **Security & Auth** | Spring Security 6, JJWT (HMAC-SHA256/RSA) | Stateless session management, token refresh mechanism, method security (`@PreAuthorize`), password hashing with BCrypt (strength 12). |
| **Persistence** | Spring Data JPA, Hibernate, MySQL 8 | Declarative `@Transactional` boundaries, dirty checking, composite indexes, relational foreign keys, row-level locking (`PESSIMISTIC_WRITE`) for inventory updates. |
| **Reporting & Export**| JasperReports 6.x, Apache POI 5.x | High-fidelity pixel-perfect invoice/slip PDF generation via Jasper, streaming Excel spreadsheets via POI SXSSF for massive stock histories. |
| **Containerization** | Docker, Docker Compose | Consistent reproducible environments for MySQL, Spring Boot app, and Nginx reverse proxy frontend. |

---

## 3. Module Breakdown (21 Modules)

1. **Authentication (`auth`)**: User login, JWT generation, refresh tokens, password reset, session validation.
2. **User Management (`users`)**: User lifecycle, profile management, status toggles (active/suspended), branch assignment.
3. **Role & Permission Management (`roles`)**: Dynamic RBAC, permission matrices, module-level and action-level grants.
4. **Dashboard & Analytics (`dashboard`)**: Real-time KPI counters (gross revenue, cost of goods, net profit, low-stock warnings, accounts payable/receivable).
5. **Product Management (`products`)**: SKU, barcode, unit of measure (UOM), cost price, selling price, tax rates, reorder thresholds, batch/expiry flags.
6. **Category Management (`categories`)**: Hierarchical tree-based category classification.
7. **Brand Management (`brands`)**: Brand tracking, filtering, and reporting.
8. **Supplier Management (`suppliers`)**: Vendor profiles, contact details, payment terms, outstanding payables ledger.
9. **Customer Management (`customers`)**: Customer profiles, loyalty tiers, credit limits, accounts receivable ledger.
10. **Purchase Management (`purchases`)**: Purchase Orders (PO), Goods Received Notes (GRN), invoice matching, purchase bill statuses (`DRAFT`, `ORDERED`, `RECEIVED`, `CANCELLED`).
11. **Sales Management (`sales`)**: Point of Sale (POS) and B2B Invoicing, itemized lines, discounts, tax calculations, status lifecycle (`DRAFT`, `CONFIRMED`, `PAID`, `VOID`).
12. **Stock Management (`stock`)**: Current stock snapshots, warehouse/store distribution, safety stock, low-stock alerts, valuation (FIFO/Weighted Average).
13. **Stock Movement Ledger (`stock-movements`)**: Immutable ledger recording all incoming, outgoing, and adjustment stock transactions with before/after balances.
14. **Sales Returns (`sales-returns`)**: Customer return authorization, item inspection (return to inventory vs. scrap), credit notes, refund processing.
15. **Purchase Returns (`purchase-returns`)**: Debit notes to suppliers, dispatch of defective stock, supplier ledger credit.
16. **Payment Management (`payments`)**: Multi-method payments (Cash, Bank Transfer, Cheque, Card, Credit), partial payment allocations against invoices and bills.
17. **Expense Management (`expenses`)**: Operational expense categories, expense approval workflows, payment receipts attachment, financial ledger deduction.
18. **Reports & Exports (`reports`)**: Daily sales summary, profit & loss statement, inventory valuation report, tax summary, customer/supplier aging reports, PDF invoice printing & Excel data dumps.
19. **Notifications & Alerts (`notifications`)**: System alerts for critical inventory depletion, invoice due dates, unapproved expenses, and abnormal stock adjustments.
20. **Audit Logs (`audit`)**: Non-repudiation tracking of all write actions: timestamp, actor ID, IP address, module, entity ID, previous payload vs. new payload.
21. **Business Settings (`settings`)**: Store details, currency symbol, decimal precision, tax configuration (VAT/GST), invoice prefixes, sequence numbers.

---

## 4. Security Strategy

### 4.1 Authentication & Authorization Flow
```mermaid
sequenceDiagram
    autonumber
    actor User as User / Client App
    participant Filter as JwtAuthenticationFilter
    participant Provider as AuthenticationManager
    participant DB as User & Role Repository
    participant Controller as Protected Controller

    User->>Filter: POST /api/v1/auth/login (username, password)
    Filter->>Provider: authenticate(UsernamePasswordAuthenticationToken)
    Provider->>DB: findByUsernameWithRolesAndPermissions()
    DB-->>Provider: User Details & Hashed Password
    Provider-->>Filter: Authentication Verified
    Filter-->>User: 200 OK + JWT Access Token (15m) + Refresh Token (7d)

    User->>Filter: GET /api/v1/sales (Authorization: Bearer <token>)
    Filter->>Filter: Validate signature & expiry, extract Claims & Authorities
    Filter->>SecurityContext: SecurityContextHolder.setAuthentication(...)
    Filter->>Controller: Dispatch request
    Controller->>Controller: @PreAuthorize("hasAuthority('SALE_VIEW')")
    Controller-->>User: 200 OK with Data
```

### 4.2 Security Guidelines Implemented
1. **No Hardcoded Secrets**: Secrets are pulled exclusively from environment variables (e.g., `APP_JWT_SECRET`, `SPRING_DATASOURCE_PASSWORD`).
2. **Stateless JWT with Short TTL**:
   - Access token: 15–30 minutes lifespan.
   - Refresh token: Stored in an encrypted database table with single-use rotation and device fingerprinting.
3. **Password Policy**: Enforced BCrypt with cost factor 12.
4. **Input Sanitization & Injection Prevention**:
   - Hibernate parameterized queries prevent SQL Injection.
   - Bean validation (`@NotBlank`, `@Pattern`, `@PositiveOrZero`) prevents malformed input.
5. **CORS & CSRF**:
   - Explicit CORS configuration whitelist.
   - CSRF is disabled for purely stateless JWT endpoints, with strict SameSite cookies where applicable.
6. **Rate Limiting**: Integrated bucket4j filter on sensitive auth endpoints to mitigate brute-force attempts.

---

## 5. Reporting Strategy (JasperReports & Apache POI)

### 5.1 High-Fidelity PDF Generation (JasperReports)
- **Use Cases**: Sales Invoices, POS Thermal Receipts (80mm), Purchase Orders, Return Credit/Debit Notes.
- **Design Pattern**: Pre-compiled `.jasper` templates stored in `src/main/resources/reports/`.
- **Data Source**: DTO collections passed via `JRBeanCollectionDataSource` alongside parameters (Company Logo, VAT No, Customer Details).
- **Output Streaming**: Rendered directly to `ByteArrayResource` and streamed via `ResponseEntity<byte[]>` with `Content-Type: application/pdf`.

### 5.2 Big Data & Analytics Export (Apache POI)
- **Use Cases**: Inventory Valuation Report, Stock Movement History, Daily Sales Ledger, Accounts Aging.
- **Performance Strategy**: Apache POI `SXSSFWorkbook` (streaming XML workbook) with a fixed window size (e.g., 100 rows in memory) to prevent `OutOfMemoryError` when exporting 100,000+ stock ledger records.

---

## 6. Frontend Page Structure & UX Flow

```mermaid
graph TD
    Root[App Root] --> AuthLayout[Auth Layout]
    Root --> AppLayout[App Dashboard Layout]

    AuthLayout --> Login[Login Page]
    AuthLayout --> Forgot[Forgot Password]

    AppLayout --> Header[Top Navigation & Alerts & Profile]
    AppLayout --> Sidebar[Collapsible Navigation Menu]
    AppLayout --> PageView[Content Viewport]

    Sidebar --> M1[Dashboard]
    Sidebar --> M2[Inventory]
    Sidebar --> M3[Purchases]
    Sidebar --> M4[Sales & POS]
    Sidebar --> M5[Returns]
    Sidebar --> M6[Finance & Payments]
    Sidebar --> M7[Partners]
    Sidebar --> M8[Reports]
    Sidebar --> M9[Administration]

    M2 --> P_Prod[Product Catalog]
    M2 --> P_Move[Stock Movement History]
    M2 --> P_Adj[Stock Adjustments]

    M3 --> P_PO[Purchase Orders]
    M3 --> P_Supp[Suppliers]

    M4 --> P_POS[Fast Point-of-Sale]
    M4 --> P_Invoices[Sales Invoices]
    M4 --> P_Cust[Customers]

    M5 --> P_SRet[Sales Returns]
    M5 --> P_PRet[Purchase Returns]

    M6 --> P_Pay[Payment Transactions]
    M6 --> P_Exp[Expense Tracking]

    M8 --> P_R_Sales[Sales Reports]
    M8 --> P_R_Stock[Stock Valuation Report]
    M8 --> P_R_PL[Profit & Loss]

    M9 --> P_Users[User Management]
    M9 --> P_Roles[Roles & Permissions]
    M9 --> P_Audit[Audit Trail]
    M9 --> P_Settings[Business Settings]
```

---

## 7. Recommended Directory Structure

```
stock-management-system/
├── backend/
│   ├── pom.xml
│   ├── mvnw
│   ├── mvnw.cmd
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/business/stock/
│   │   │   │   ├── StockManagementApplication.java
│   │   │   │   ├── common/
│   │   │   │   │   ├── config/             # Security, JPA, Swagger, Cors configs
│   │   │   │   │   ├── exception/          # GlobalExceptionHandler, Custom exceptions
│   │   │   │   │   ├── response/           # ApiResponse<T>, PageResponse<T>
│   │   │   │   │   ├── audit/              # AuditableEntity, Spring Security AuditorAware
│   │   │   │   │   └── util/               # BarcodeGenerator, NumberFormatters
│   │   │   │   └── modules/
│   │   │   │       ├── auth/               # AuthController, JwtProvider, DTOs
│   │   │   │       ├── user/               # User, Role, Permission entities & services
│   │   │   │       ├── product/            # Product, Category, Brand entities & services
│   │   │   │       ├── stock/              # Stock, StockMovement, Adjustment services
│   │   │   │       ├── supplier/           # Supplier entity, repo, service
│   │   │   │       ├── customer/           # Customer entity, repo, service
│   │   │   │       ├── purchase/           # Purchase, PurchaseItem, PurchaseReturn
│   │   │   │       ├── sale/               # Sale, SaleItem, SaleReturn
│   │   │   │       ├── payment/            # Payment, PaymentAllocation
│   │   │   │       ├── expense/            # Expense, ExpenseCategory
│   │   │   │       ├── report/             # Jasper & POI report generators
│   │   │   │       ├── auditlog/           # AuditLog entity, AOP aspect
│   │   │   │       └── settings/           # BusinessSettings entity, service
│   │   │   └── resources/
│   │   │       ├── application.yml
│   │   │       ├── application-dev.yml
│   │   │       ├── application-prod.yml
│   │   │       ├── db/migration/           # Flyway / SQL schema baseline
│   │   │       └── reports/                # JasperReports templates (*.jrxml)
│   │   └── test/
│   │       └── java/com/business/stock/    # Unit & Integration tests
├── frontend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── index.html
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── api/                            # Axios client, interceptors, API endpoints
│       ├── assets/                         # SVG icons, images
│       ├── components/
│       │   ├── common/                     # Buttons, Modal, Table, Input, Badge
│       │   ├── layout/                     # Sidebar, Header, Breadcrumbs, PageLayout
│       │   └── feedback/                   # Toast notification, ConfirmDialog, Loader
│       ├── features/                       # Modular business features
│       │   ├── auth/                       # Login, auth store, protected routes
│       │   ├── dashboard/                  # Dashboard widgets & charts
│       │   ├── products/                   # Catalog, create/edit modals, barcode view
│       │   ├── stock/                      # Movement tables, adjustment dialogs
│       │   ├── purchases/                  # PO builder, receiving wizard, list
│       │   ├── sales/                      # POS screen, invoice creation, list
│       │   ├── returns/                    # Sales & purchase return workflows
│       │   ├── payments/                   # Payment recording, allocation views
│       │   ├── expenses/                   # Expense log, categories
│       │   ├── reports/                    # Report viewer, date pickers, export buttons
│       │   ├── users/                      # User & role manager
│       │   └── settings/                   # Store config & system parameters
│       ├── hooks/                          # Custom hooks (useAuth, useDebounce, usePagination)
│       ├── types/                          # Global TypeScript interfaces & DTO types
│       └── utils/                          # Currency, date formats, validation schemas
├── docs/
│   ├── architecture.md                     # System architecture & strategies
│   ├── database.md                         # Database schema & entity relationships
│   ├── business-rules.md                   # Core business logic & stock movements
│   ├── api.md                              # REST API specifications
│   └── development-progress.md             # Phased implementation log
└── docker/
    ├── docker-compose.yml                  # Local development stack (MySQL + Backend + Frontend)
    ├── Dockerfile.backend                  # Multi-stage JDK 21 build
    ├── Dockerfile.frontend                 # Multi-stage Node -> Nginx build
    └── nginx.conf                          # Frontend reverse proxy config
```

---

## 8. Development Roadmap (12 Structured Phases)

Each phase must be planned, documented, implemented, verified with builds/tests, and approved before advancing.

```mermaid
timeline
    title System Implementation Roadmap
    Phase 1 : Project Setup, Docker, Database Baseline & Core Framework
    Phase 2 : Authentication, RBAC & Security Infrastructure
    Phase 3 : Master Data (Categories, Brands, Products, UOM, Barcodes)
    Phase 4 : Core Stock Management & Auditable Movement Ledger
    Phase 5 : Supplier Management & Purchase Order (Procurement) Workflow
    Phase 6 : Customer Management, POS & Sales Invoicing Workflow
    Phase 7 : Sales Returns & Purchase Returns Engine
    Phase 8 : Payment Processing & Accounts Payable/Receivable Ledger
    Phase 9 : Expense Tracking & Category Management
    Phase 10 : JasperReports (Invoices/Receipts) & Apache POI (Excel Exports)
    Phase 11 : Business Analytics, Dashboard KPIs & Audit Logging
    Phase 12 : Frontend React Modernization, Polish & End-to-End Validation
```
