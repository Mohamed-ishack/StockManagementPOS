import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { LoginPage } from '../pages/LoginPage';
import { AdminLayout } from '../layouts/AdminLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

// Route-level code splitting via lazy loading
const DashboardPage = lazy(() => import('../pages/DashboardPage').then(m => ({ default: m.DashboardPage })));
const ProductList = lazy(() => import('../pages/products/ProductList').then(m => ({ default: m.ProductList })));
const ProductCreate = lazy(() => import('../pages/products/ProductCreate').then(m => ({ default: m.ProductCreate })));
const ProductEdit = lazy(() => import('../pages/products/ProductEdit').then(m => ({ default: m.ProductEdit })));
const ProductDetails = lazy(() => import('../pages/products/ProductDetails').then(m => ({ default: m.ProductDetails })));
const PurchaseList = lazy(() => import('../pages/purchases/PurchaseList').then(m => ({ default: m.PurchaseList })));
const CreatePurchase = lazy(() => import('../pages/purchases/CreatePurchase').then(m => ({ default: m.CreatePurchase })));
const PurchaseDetails = lazy(() => import('../pages/purchases/PurchaseDetails').then(m => ({ default: m.PurchaseDetails })));
const PurchaseInvoicePage = lazy(() => import('../pages/purchases/PurchaseInvoicePage').then(m => ({ default: m.PurchaseInvoicePage })));
const SalesList = lazy(() => import('../pages/sales/SalesList').then(m => ({ default: m.SalesList })));
const POSPage = lazy(() => import('../pages/pos/POSPage').then(m => ({ default: m.POSPage })));
const CreateSale = lazy(() => import('../pages/sales/CreateSale').then(m => ({ default: m.CreateSale })));
const SaleDetails = lazy(() => import('../pages/sales/SaleDetails').then(m => ({ default: m.SaleDetails })));
const SalesInvoicePage = lazy(() => import('../pages/sales/SalesInvoicePage').then(m => ({ default: m.SalesInvoicePage })));
const StockDashboard = lazy(() => import('../pages/stock/StockDashboard').then(m => ({ default: m.StockDashboard })));
const ReportsPage = lazy(() => import('../pages/reports/ReportsPage').then(m => ({ default: m.ReportsPage })));
const BusinessSettingsPage = lazy(() => import('../pages/settings/BusinessSettingsPage').then(m => ({ default: m.BusinessSettingsPage })));
const CategoryList = lazy(() => import('../pages/categories/CategoryList').then(m => ({ default: m.CategoryList })));
const BrandList = lazy(() => import('../pages/brands/BrandList').then(m => ({ default: m.BrandList })));
const UnitList = lazy(() => import('../pages/units/UnitList').then(m => ({ default: m.UnitList })));
const ReturnsPage = lazy(() => import('../pages/returns/ReturnsPage').then(m => ({ default: m.ReturnsPage })));
const CustomerList = lazy(() => import('../pages/customers/CustomerList').then(m => ({ default: m.CustomerList })));
const SupplierList = lazy(() => import('../pages/suppliers/SupplierList').then(m => ({ default: m.SupplierList })));
const PaymentList = lazy(() => import('../pages/payments/PaymentList').then(m => ({ default: m.PaymentList })));
const UserList = lazy(() => import('../pages/users/UserList').then(m => ({ default: m.UserList })));
const ExpenseList = lazy(() => import('../pages/expenses/ExpenseList').then(m => ({ default: m.ExpenseList })));
const AttendancePage = lazy(() => import('../pages/attendance/AttendancePage').then(m => ({ default: m.AttendancePage })));
const MyAttendancePage = lazy(() => import('../pages/attendance/MyAttendancePage').then(m => ({ default: m.MyAttendancePage })));

const RouteLoadingFallback: React.FC = () => (
  <div className="flex h-96 items-center justify-center">
    <LoadingSpinner message="Loading view..." size="lg" />
  </div>
);

export const AppRoutes: React.FC = () => {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <Routes>
        {/* Public Authentication Route */}
        <Route path="/login" element={<LoginPage />} />

        {/* Protected Enterprise Routes */}
        <Route element={<ProtectedRoute />}>
          {/* Full-screen high-speed POS terminal */}
          <Route path="/pos" element={<POSPage />} />

          <Route element={<AdminLayout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            
            {/* Product Management Routes */}
            <Route path="/products" element={<ProductList />} />
            <Route path="/products/create" element={<ProductCreate />} />
            <Route path="/products/edit/:id" element={<ProductEdit />} />
            <Route path="/products/:id" element={<ProductDetails />} />
            <Route path="/categories" element={<CategoryList />} />
            <Route path="/brands" element={<BrandList />} />
            <Route path="/units" element={<UnitList />} />
            <Route path="/stock" element={<StockDashboard />} />

            {/* Sales Management Routes */}
            <Route path="/sales" element={<SalesList />} />
            <Route path="/sales/create" element={<CreateSale />} />
            <Route path="/sales/:id" element={<SaleDetails />} />
            <Route path="/sales/:id/invoice" element={<SalesInvoicePage />} />

            <Route path="/returns" element={<ReturnsPage />} />
            <Route path="/customers" element={<CustomerList />} />
            <Route path="/payments" element={<PaymentList />} />
            <Route path="/my-attendance" element={<MyAttendancePage />} />

            {/* Manager & Admin Only Routes */}
            <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']} />}>
              <Route path="/purchases" element={<PurchaseList />} />
              <Route path="/purchases/create" element={<CreatePurchase />} />
              <Route path="/purchases/:id" element={<PurchaseDetails />} />
              <Route path="/purchases/:id/invoice" element={<PurchaseInvoicePage />} />
              <Route path="/suppliers" element={<SupplierList />} />
              <Route path="/expenses" element={<ExpenseList />} />
              <Route path="/attendance" element={<AttendancePage />} />
              <Route path="/reports" element={<ReportsPage />} />
            </Route>

            {/* Admin Only Routes */}
            <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
              <Route path="/users" element={<UserList />} />
              <Route path="/settings" element={<BusinessSettingsPage />} />
            </Route>
          </Route>
        </Route>

        {/* Fallback route */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
