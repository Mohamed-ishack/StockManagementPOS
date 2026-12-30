export type UserRole = 'ADMIN' | 'MANAGER' | 'STAFF' | 'CASHIER' | string;

export interface RoleDetail {
  id: number;
  name: string;
  displayName: string;
  description?: string;
  system: boolean;
}

export interface User {
  id: number;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  roles: string[];
  roleDetails?: RoleDetail[];
  superAdmin?: boolean;
  active?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserFormData {
  username: string;
  email: string;
  password?: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  roles: string[];
  active?: boolean;
}

export interface UserFilterParams {
  search?: string;
  active?: boolean;
  role?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export interface UserMetrics {
  total: number;
  active: number;
  inactive: number;
  admins: number;
  managers: number;
  staff: number;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: User;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  timestamp?: string;
  path?: string;
}

export interface ApiError {
  success: boolean;
  message: string;
  timestamp?: string;
  path?: string;
  validationErrors?: Record<string, string>;
}

export interface DashboardSummary {
  totalProducts: number;
  activeProducts: number;
  currentStockValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  todaySales: number;
  todayPurchases: number;
  todayExpenses: number;
  todayProfit: number;
  customerOutstanding: number;
  supplierOutstanding: number;
}

export interface DailyChartPoint {
  date: string;
  amount: number;
  count: number;
}

export interface SalesVsPurchasesPoint {
  date: string;
  sales: number;
  purchases: number;
}

export interface TopSellingProductPoint {
  productId: number;
  productName: string;
  sku: string;
  totalQuantitySold: number;
  totalRevenue: number;
}

export interface CategorySalesPoint {
  categoryName: string;
  totalSales: number;
  totalQuantity: number;
}

export interface DashboardCharts {
  salesLast7Days: DailyChartPoint[];
  purchasesLast7Days: DailyChartPoint[];
  expensesLast7Days: DailyChartPoint[];
  salesVsPurchases: SalesVsPurchasesPoint[];
  topSellingProducts: TopSellingProductPoint[];
  salesByCategory: CategorySalesPoint[];
}

export interface CategoryOption {
  id: number;
  name: string;
  code?: string;
  active?: boolean;
}

export interface Category {
  id: number;
  name: string;
  description?: string | null;
  parentId?: number | null;
  parentName?: string | null;
  active: boolean;
  productCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoryFormData {
  name: string;
  description?: string;
  parentId?: number | null;
  active: boolean;
}

export interface CategoryFilterParams {
  search?: string;
  active?: boolean;
  page?: number;
  size?: number;
  sort?: string;
}

export interface CategoryHierarchyNode extends Category {
  children: CategoryHierarchyNode[];
}

export interface BrandOption {
  id: number;
  name: string;
  code?: string;
  active?: boolean;
}

export interface Brand {
  id: number;
  name: string;
  description?: string | null;
  active: boolean;
  productCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface BrandFormData {
  name: string;
  description?: string;
  active: boolean;
}

export interface BrandFilterParams {
  search?: string;
  active?: boolean;
  page?: number;
  size?: number;
  sort?: string;
}

export interface UnitOption {
  id: number;
  name: string;
  shortName: string;
  allowDecimals?: boolean;
  active?: boolean;
}

export interface Unit {
  id: number;
  name: string;
  shortName: string;
  allowDecimal: boolean;
  active: boolean;
  productCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface UnitFormData {
  name: string;
  shortName: string;
  allowDecimal: boolean;
  active: boolean;
}

export interface UnitFilterParams {
  search?: string;
  active?: boolean;
  page?: number;
  size?: number;
  sort?: string;
}

export interface Product {
  id: number;
  sku: string;
  barcode?: string;
  name: string;
  description?: string;
  categoryId: number;
  categoryName?: string;
  brandId?: number;
  brandName?: string;
  unitId: number;
  unitName?: string;
  unitShortName?: string;
  purchasePrice: number;
  sellingPrice: number;
  taxPercentage: number;
  minimumStock: number;
  active: boolean;
  imageUrl?: string;
  currentStock: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductFormData {
  sku: string;
  barcode?: string;
  name: string;
  description?: string;
  categoryId: number;
  brandId?: number | null;
  unitId: number;
  purchasePrice: number;
  sellingPrice: number;
  taxPercentage: number;
  minimumStock: number;
  active?: boolean;
  imageUrl?: string;
}

export interface PageResponse<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export type PaymentStatus = 'PAID' | 'PARTIAL' | 'PENDING' | 'CREDIT' | 'REFUNDED';
export type PaymentMethod = 'CASH' | 'UPI' | 'CARD' | 'BANK_TRANSFER' | 'CREDIT';
export type PurchaseStatus = 'DRAFT' | 'ORDERED' | 'RECEIVED' | 'CANCELLED';

export interface PaymentResponse {
  id: number;
  paymentNumber: string;
  paymentMethod: PaymentMethod;
  amount: number;
  paymentDate: string;
  referenceType: string;
  referenceId: number;
  referenceLabel?: string;
  status: PaymentStatus;
  transactionId?: string;
  notes?: string;
  createdBy: string;
  active?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type PaymentReferenceType =
  | 'SALE'
  | 'PURCHASE'
  | 'CUSTOMER_BALANCE'
  | 'SUPPLIER_BALANCE'
  | 'EXPENSE';

export interface RecordPaymentRequest {
  paymentMethod: PaymentMethod;
  amount: number;
  paymentDate: string;
  referenceType: PaymentReferenceType | string;
  referenceId: number;
  transactionId?: string;
  notes?: string;
}

export interface OutstandingBalanceResponse {
  entityType: string;
  entityId: number;
  entityIdentifier: string;
  totalAmount: number;
  totalPaid: number;
  totalReturns: number;
  outstandingBalance: number;
  paymentStatus: PaymentStatus;
}

export interface RefundPaymentRequest {
  reason: string;
}

export interface PaymentFilterParams {
  referenceType?: string;
  referenceId?: number;
  paymentMethod?: PaymentMethod;
  status?: PaymentStatus;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export interface SupplierOption {
  id: number;
  name: string;
  companyName?: string;
  phone: string;
  email?: string;
  active?: boolean;
}

export interface Supplier {
  id: number;
  name: string;
  companyName?: string;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  gstNumber?: string;
  openingBalance: number;
  totalPurchases: number;
  totalPaid: number;
  totalReturns: number;
  currentBalance: number;
  active: boolean;
  purchaseCount: number;
  createdAt: string;
  updatedAt?: string;
}

export interface SupplierFormData {
  name: string;
  companyName?: string;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  gstNumber?: string;
  openingBalance?: number;
  active?: boolean;
}

export interface SupplierFilterParams {
  search?: string;
  active?: boolean;
  page?: number;
  size?: number;
  sort?: string;
}

export interface PurchaseItemRequest {
  productId: number;
  quantity: number;
  purchasePrice: number;
  discount: number;
  taxPercentage: number;
}

export interface PurchaseRequest {
  invoiceNumber: string;
  supplierId: number;
  purchaseDate: string;
  items: PurchaseItemRequest[];
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod | null;
  paidAmount?: number;
  notes?: string;
}

export interface PurchaseItemResponse {
  id: number;
  productId: number;
  productSku: string;
  productName: string;
  quantity: number;
  purchasePrice: number;
  discount: number;
  taxPercentage: number;
  taxAmount: number;
  total: number;
}

export interface PurchaseResponse {
  id: number;
  invoiceNumber: string;
  supplierId: number;
  supplierName: string;
  supplierPhone: string;
  purchaseDate: string;
  subtotal: number;
  discount: number;
  taxAmount: number;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  paymentStatus: PaymentStatus;
  status: PurchaseStatus;
  items: PurchaseItemResponse[];
  createdAt: string;
  updatedAt?: string;
}

export type SaleStatus = 'DRAFT' | 'CONFIRMED' | 'COMPLETED' | 'VOID';

export interface CustomerOption {
  id: number;
  name: string;
  phone: string;
  email?: string;
  currentBalance?: number;
  active?: boolean;
}

export interface Customer {
  id: number;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  gstNumber?: string;
  creditLimit: number;
  openingBalance: number;
  totalSales: number;
  totalPaid: number;
  totalReturns: number;
  currentBalance: number;
  active: boolean;
  saleCount: number;
  createdAt: string;
  updatedAt?: string;
}

export interface CustomerFormData {
  name: string;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  gstNumber?: string;
  creditLimit?: number;
  openingBalance?: number;
  active?: boolean;
}

export interface CustomerFilterParams {
  search?: string;
  active?: boolean;
  page?: number;
  size?: number;
  sort?: string;
}

export interface SaleItemRequest {
  productId: number;
  quantity: number;
  sellingPrice: number;
  discount: number;
  taxPercentage: number;
}

export interface SaleRequest {
  invoiceNumber?: string;
  customerId?: number | null;
  saleDate: string;
  items: SaleItemRequest[];
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod | null;
  paidAmount?: number;
  notes?: string;
}

export interface SaleItemResponse {
  id: number;
  productId: number;
  productSku: string;
  productName: string;
  quantity: number;
  sellingPrice: number;
  taxPercentage: number;
  discount: number;
  total: number;
}

export interface SaleResponse {
  id: number;
  invoiceNumber: string;
  customerId: number;
  customerName: string;
  customerPhone: string;
  saleDate: string;
  subtotal: number;
  discount: number;
  taxAmount: number;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  paymentMethod?: PaymentMethod | string;
  paymentStatus: PaymentStatus;
  status: SaleStatus;
  items: SaleItemResponse[];
  createdAt: string;
  updatedAt?: string;
}

export type StockMovementType =
  | 'OPENING_STOCK'
  | 'PURCHASE'
  | 'SALE'
  | 'SALES_RETURN'
  | 'PURCHASE_RETURN'
  | 'ADJUSTMENT_IN'
  | 'ADJUSTMENT_OUT'
  | 'DAMAGE'
  | 'TRANSFER_IN'
  | 'TRANSFER_OUT';

export type StockStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export type ReturnStatus = 'PENDING' | 'APPROVED' | 'COMPLETED' | 'REJECTED';
export type ReturnItemAction = 'RESTOCK' | 'SCRAP' | 'REPAIR';

export interface SalesReturnItemRequest {
  productId: number;
  quantity: number;
  action?: ReturnItemAction;
}

export interface SalesReturnRequest {
  returnNumber: string;
  saleId: number;
  returnDate: string;
  reason: string;
  items: SalesReturnItemRequest[];
}

export interface SalesReturnItemResponse {
  id: number;
  productId: number;
  productSku: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
  action: ReturnItemAction;
}

export interface SalesReturnResponse {
  id: number;
  returnNumber: string;
  saleId: number;
  saleInvoiceNumber: string;
  customerId: number;
  customerName: string;
  returnDate: string;
  totalAmount: number;
  status: ReturnStatus;
  reason: string;
  items: SalesReturnItemResponse[];
  createdAt: string;
}

export interface PurchaseReturnItemRequest {
  productId: number;
  quantity: number;
}

export interface PurchaseReturnRequest {
  returnNumber: string;
  purchaseId: number;
  returnDate: string;
  reason?: string;
  items: PurchaseReturnItemRequest[];
}

export interface PurchaseReturnItemResponse {
  id: number;
  productId: number;
  productSku: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface PurchaseReturnResponse {
  id: number;
  returnNumber: string;
  purchaseId: number;
  purchaseInvoiceNumber: string;
  supplierId: number;
  supplierName: string;
  returnDate: string;
  totalAmount: number;
  status: ReturnStatus;
  items: PurchaseReturnItemResponse[];
  createdAt: string;
}

export interface ReturnFilterParams {
  search?: string;
  saleId?: number;
  purchaseId?: number;
  customerId?: number;
  supplierId?: number;
  status?: ReturnStatus;
  startDate?: string;
  endDate?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export interface ProductStock {
  productId: number;
  sku: string;
  barcode?: string;
  productName: string;
  categoryName?: string;
  brandName?: string;
  unitName?: string;
  unitSymbol?: string;
  purchasePrice: number;
  sellingPrice: number;
  currentStock: number;
  minimumStock: number;
  stockValueAtPurchasePrice: number;
  stockValueAtSellingPrice: number;
  isLowStock: boolean;
  isOutOfStock: boolean;
  active: boolean;
}

export interface StockMovement {
  id: number;
  productId: number;
  productSku: string;
  productName: string;
  movementType: StockMovementType;
  quantity: number;
  previousStock: number;
  newStock: number;
  referenceType: string;
  referenceId?: number;
  remarks: string;
  createdBy: string;
  createdAt: string;
}

export interface StockValuationSummary {
  totalProducts: number;
  inStockProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  totalQuantityOnHand: number;
  totalValuationAtCost: number;
  totalValuationAtRetail: number;
  potentialProfit: number;
}

export interface StockAdjustmentRequest {
  productId: number;
  quantity: number;
  movementType: StockMovementType;
  reason: string;
  remarks: string;
}

// ==========================================
// REPORTS MODULE TYPES
// ==========================================
export type ReportCategory =
  | 'SALES'
  | 'PURCHASE'
  | 'STOCK'
  | 'PRODUCT'
  | 'CUSTOMER'
  | 'SUPPLIER'
  | 'PAYMENT'
  | 'EXPENSE'
  | 'PROFIT'
  | 'INVOICE';

export type ReportType =
  | 'SALES'
  | 'PURCHASE'
  | 'STOCK'
  | 'STOCK_MOVEMENT'
  | 'LOW_STOCK'
  | 'STOCK_VALUATION'
  | 'PRODUCT'
  | 'PRODUCT_PERFORMANCE'
  | 'CUSTOMER'
  | 'CUSTOMER_OUTSTANDING'
  | 'SUPPLIER'
  | 'SUPPLIER_OUTSTANDING'
  | 'PAYMENT'
  | 'EXPENSE'
  | 'PROFIT'
  | 'INVOICE';

export type ExportFormat = 'PDF' | 'EXCEL' | 'CSV';

export interface ReportFilter {
  startDate?: string;
  endDate?: string;
  productId?: number | null;
  categoryId?: number | null;
  brandId?: number | null;
  supplierId?: number | null;
  customerId?: number | null;
  paymentMethod?: PaymentMethod | null;
  saleStatus?: SaleStatus | null;
  purchaseStatus?: PurchaseStatus | null;
  movementType?: StockMovementType | null;
  cashier?: string;
  search?: string;
  includeInactive?: boolean;
}

export interface ReportSummaryMetrics {
  totalSales: number;
  totalPurchases: number;
  currentStockValue: number;
  totalExpenses: number;
  netProfit: number;
  cashSales: number;
  upiSales: number;
  cardSales: number;
  otherSales: number;
  totalInvoices: number;
  lowStockCount: number;
  outOfStockCount: number;
}

export interface SalesReportItem {
  id: number;
  invoiceNumber: string;
  date: string;
  customerName: string;
  productName: string;
  categoryName: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  taxAmount: number;
  total: number;
  paymentStatus: string;
}

export interface PurchaseReportItem {
  id: number;
  invoiceNumber: string;
  date: string;
  supplierName: string;
  productName: string;
  categoryName: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  taxAmount: number;
  total: number;
  paymentStatus: string;
}

export interface StockReportItem {
  productId: number;
  sku: string;
  productName: string;
  categoryName: string;
  brandName: string;
  unitName: string;
  currentStock: number;
  minimumStock: number;
  purchasePrice: number;
  sellingPrice: number;
  stockValueAtCost: number;
  stockValueAtRetail: number;
  status: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | string;
}

export interface ExpenseReportItem {
  id: number;
  date: string;
  categoryName: string;
  description: string;
  referenceNumber?: string;
  paymentMethod: string;
  amount: number;
  createdBy: string;
}

export interface ProfitReportSummary {
  startDate: string;
  endDate: string;
  totalSales: number;
  costOfGoodsSold: number;
  grossProfit: number;
  totalExpenses: number;
  netProfit: number;
  profitMarginPercentage: number;
}

export interface ProfitReportItem {
  date: string;
  salesAmount: number;
  cogsAmount: number;
  grossProfit: number;
  expenseAmount: number;
  netProfit: number;
}

export interface ProfitReportResponse {
  summary: ProfitReportSummary;
  items: ProfitReportItem[];
}

export interface CustomerOutstandingItem {
  customerId: number;
  customerName: string;
  phone: string;
  email: string;
  totalSales: number;
  totalPaid: number;
  outstandingBalance: number;
  status: string;
}

export interface SupplierOutstandingItem {
  supplierId: number;
  supplierName: string;
  companyName: string;
  phone: string;
  email: string;
  totalPurchases: number;
  totalPaid: number;
  outstandingBalance: number;
  status: string;
}

// ==========================================
// INVOICE & BUSINESS SETTINGS TYPES
// ==========================================
export interface InvoiceItem {
  productName: string;
  sku: string;
  quantity: number;
  rate: number;
  discount: number;
  tax: number;
  total: number;
}

export interface InvoiceFullDetails {
  invoiceType: 'SALES' | 'PURCHASE';
  invoiceTitle: string;
  invoiceNumber: string;
  invoiceDate: string;

  // Business Metadata
  businessName: string;
  businessLogo?: string;
  businessAddress?: string;
  businessPhone?: string;
  businessEmail?: string;
  businessGst?: string;
  currencySymbol: string;

  // Customer / Supplier Details
  partyType: string;
  partyName: string;
  partyAddress?: string;
  partyPhone?: string;
  partyEmail?: string;
  partyGst?: string;

  // Financial Summary
  subtotal: number;
  discount: number;
  taxAmount: number;
  grandTotal: number;
  paymentMethod?: string;
  paidAmount: number;
  balance: number;
  paymentStatus?: string;

  // Footer
  invoiceFooter?: string;
  thankYouMessage?: string;
  termsAndConditions?: string;

  // Items
  items: InvoiceItem[];
}

export interface BusinessSettings {
  id: number;
  companyName: string;
  businessName?: string;
  logoUrl?: string;
  businessLogo?: string;
  address?: string;
  phone?: string;
  email?: string;
  currencyCode: string;
  currencySymbol: string;
  currency?: string;
  taxEnabled?: boolean;
  taxName?: string;
  defaultTaxRate: number;
  taxIdentificationNumber?: string;
  gstNumber?: string;
  invoicePrefix?: string;
  purchasePrefix?: string;
  invoiceFooter?: string;
  thankYouMessage?: string;
  termsAndConditions?: string;
  defaultPaymentMethod?: string;
  lowStockThreshold?: number;
}

export interface BusinessSettingsFormData {
  companyName: string;
  businessName?: string;
  logoUrl?: string;
  businessLogo?: string;
  address?: string;
  phone?: string;
  email?: string;
  currencyCode: string;
  currencySymbol: string;
  taxEnabled?: boolean;
  taxName?: string;
  defaultTaxRate: number;
  taxIdentificationNumber?: string;
  gstNumber?: string;
  invoicePrefix?: string;
  purchasePrefix?: string;
  invoiceFooter?: string;
  thankYouMessage?: string;
  termsAndConditions?: string;
  defaultPaymentMethod?: string;
  lowStockThreshold?: number;
}

// ==========================================
// EXPENSE MANAGEMENT TYPES
// ==========================================
export interface ExpenseCategory {
  id: number;
  name: string;
  description?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseCategoryFormData {
  name: string;
  description?: string;
}

export interface Expense {
  id: number;
  categoryId: number;
  categoryName: string;
  amount: number;
  description?: string;
  expenseDate: string;
  paymentMethod: PaymentMethod;
  referenceNumber?: string;
  createdBy: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseFormData {
  categoryId: number;
  amount: number;
  description?: string;
  expenseDate: string;
  paymentMethod: PaymentMethod;
  referenceNumber?: string;
}

export interface ExpenseFilterParams {
  categoryId?: number;
  paymentMethod?: PaymentMethod | string;
  active?: boolean;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export interface ExpenseCategoryBreakdown {
  categoryName: string;
  totalAmount: number;
  count: number;
  percentageOfTotal: number;
}

export interface ExpensePeriodBreakdown {
  periodLabel: string;
  totalAmount: number;
  count: number;
}

export interface ExpenseSummary {
  totalExpenses: number;
  totalCount: number;
  startDate: string;
  endDate: string;
  categoryBreakdowns: ExpenseCategoryBreakdown[];
  periodicBreakdowns: ExpensePeriodBreakdown[];
}



// ==========================================
// EMPLOYEE & ATTENDANCE MODULE TYPES
// ==========================================
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'LATE' | 'ON_LEAVE';

export interface Employee {
  id: number;
  employeeCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email?: string;
  phone: string;
  department?: string;
  designation?: string;
  joiningDate: string;
  monthlySalary: number;
  address?: string;
  userId?: number;
  username?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EmployeeOption {
  id: number;
  employeeCode: string;
  fullName: string;
  department?: string;
  designation?: string;
}

export interface EmployeeFormData {
  employeeCode?: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone: string;
  department?: string;
  designation?: string;
  joiningDate: string;
  monthlySalary?: number;
  address?: string;
  userId?: number | null;
  active?: boolean;
}

export interface EmployeeFilterParams {
  department?: string;
  active?: boolean;
  search?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export interface AttendanceRecord {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  department?: string;
  designation?: string;
  attendanceDate: string;
  status: AttendanceStatus;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  workingHours?: number | null;
  notes?: string | null;
  markedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceMarkRequest {
  employeeId: number;
  attendanceDate: string;
  status: AttendanceStatus;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  notes?: string | null;
}

export interface AttendanceBulkEntry {
  employeeId: number;
  status: AttendanceStatus;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  notes?: string | null;
}

export interface AttendanceBulkRequest {
  attendanceDate: string;
  entries: AttendanceBulkEntry[];
}

export interface AttendanceFilterParams {
  employeeId?: number;
  department?: string;
  status?: AttendanceStatus | string;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export interface DailyRosterEntry {
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  department?: string;
  designation?: string;
  attendanceId?: number | null;
  status?: AttendanceStatus | null;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  workingHours?: number | null;
  notes?: string | null;
  markedBy?: string | null;
}

export interface DailyRosterResponse {
  date: string;
  totalEmployees: number;
  markedCount: number;
  unmarkedCount: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  halfDayCount: number;
  onLeaveCount: number;
  entries: DailyRosterEntry[];
}

export interface EmployeeAttendanceSummaryRow {
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  department?: string;
  designation?: string;
  presentDays: number;
  lateDays: number;
  halfDays: number;
  absentDays: number;
  onLeaveDays: number;
  totalMarkedDays: number;
  totalWorkingHours: number;
  attendancePercentage: number;
}

export interface AttendanceSummaryResponse {
  startDate: string;
  endDate: string;
  totalActiveEmployees: number;
  totalRecords: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  halfDayCount: number;
  onLeaveCount: number;
  totalWorkingHours: number;
  averageAttendanceRate: number;
  employeeSummaries: EmployeeAttendanceSummaryRow[];
}

export interface MyAttendanceResponse {
  linked: boolean;
  employee?: Employee | null;
  todayDate: string;
  todayRecord?: AttendanceRecord | null;
  recentRecords: AttendanceRecord[];
  presentThisMonth: number;
  lateThisMonth: number;
  absentThisMonth: number;
  halfDayThisMonth: number;
  onLeaveThisMonth: number;
  hoursThisMonth: number;
}
