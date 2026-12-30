import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Printer,
  FileDown,
  FileSpreadsheet,
  FileCode,
  TrendingUp,
  ShoppingCart,
  Boxes,
  Package,
  Receipt,
  Users,
  Building2,
  CreditCard,
  Wallet,
  AlertCircle,
  Eye,
  Download,
  List,
  Layers,
  Calendar,
  AlertTriangle,
  XCircle,
  History,
} from 'lucide-react';
import type {
  ReportCategory,
  ReportType,
  ExportFormat,
  ReportFilter,
  ReportSummaryMetrics,
  SalesReportItem,
  PurchaseReportItem,
  StockReportItem,
  ExpenseReportItem,
  ProfitReportResponse,
  CustomerOutstandingItem,
  SupplierOutstandingItem,
  PaymentResponse,
  SaleResponse,
  StockMovement,
  Product,
  CategoryOption,
  SupplierOption,
  CustomerOption,
} from '../../types';
import reportService from '../../services/reportService';
import stockService from '../../services/stockService';
import productService from '../../services/productService';
import purchaseService from '../../services/purchaseService';
import saleService from '../../services/saleService';
import { brandService } from '../../services/brandService';
import { paymentService } from '../../services/paymentService';
import invoiceService from '../../services/invoiceService';
import { Table, type Column } from '../../components/common/Table';
import { Pagination } from '../../components/common/Pagination';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { ReportFilterBar } from '../../components/reports/ReportFilterBar';
import { ReportSummaryCards } from '../../components/reports/ReportSummaryCards';

interface BrandOption {
  id: number;
  name: string;
}

interface ProductSalesAggregate {
  productName: string;
  categoryName: string;
  totalQuantity: number;
  totalRevenue: number;
  avgUnitPrice: number;
  orderCount: number;
}

interface DailySalesTrend {
  date: string;
  invoiceCount: number;
  itemsSold: number;
  totalSales: number;
}

interface SupplierPurchaseAggregate {
  supplierName: string;
  orderCount: number;
  totalQuantity: number;
  totalSpend: number;
}

interface ProductPurchaseAggregate {
  productName: string;
  categoryName: string;
  totalQuantity: number;
  totalSpend: number;
  avgUnitPrice: number;
}

interface CategoryStockAggregate {
  categoryName: string;
  productCount: number;
  totalQuantity: number;
  totalValuationAtCost: number;
  totalValuationAtRetail: number;
  lowStockCount: number;
}

interface BrandStockAggregate {
  brandName: string;
  productCount: number;
  totalQuantity: number;
  totalValuationAtCost: number;
  totalValuationAtRetail: number;
}

const REPORT_CATEGORIES: {
  category: ReportCategory;
  label: string;
  icon: React.ReactNode;
  desc: string;
}[] = [
  { category: 'SALES', label: 'Sales Reports', icon: <Receipt className="w-4 h-4" />, desc: 'Sales summaries, itemized sales, product revenue, and customer invoices' },
  { category: 'PURCHASE', label: 'Purchase Reports', icon: <ShoppingCart className="w-4 h-4" />, desc: 'Procurement orders, vendor purchases, and inwards goods' },
  { category: 'STOCK', label: 'Stock Reports', icon: <Boxes className="w-4 h-4" />, desc: 'Current stock levels, reorder alerts, and inventory valuation' },
  { category: 'PRODUCT', label: 'Product Reports', icon: <Package className="w-4 h-4" />, desc: 'Product master catalog, pricing, SKU directory, and stock audit' },
  { category: 'CUSTOMER', label: 'Customer Reports', icon: <Users className="w-4 h-4" />, desc: 'Customer sales totals, accounts receivable ledger, and overdue balances' },
  { category: 'SUPPLIER', label: 'Supplier Reports', icon: <Building2 className="w-4 h-4" />, desc: 'Vendor procurement summaries, accounts payable, and pending vendor dues' },
  { category: 'PAYMENT', label: 'Payment Reports', icon: <CreditCard className="w-4 h-4" />, desc: 'Payment breakdown (Cash, UPI, Card, Bank), transaction ledger, and cashiers' },
  { category: 'EXPENSE', label: 'Expense Reports', icon: <Wallet className="w-4 h-4" />, desc: 'Operating overheads, categorization, and payment method allocation' },
  { category: 'PROFIT', label: 'Profit Reports', icon: <TrendingUp className="w-4 h-4" />, desc: 'Gross margin, Cost of Goods Sold (COGS), operating expenses, and net profit' },
  { category: 'INVOICE', label: 'Invoice Reports', icon: <FileText className="w-4 h-4" />, desc: 'Customer invoice directory, reprint receipts, view status, and PDF download' },
];

export const ReportsPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState<ReportCategory>('SALES');

  // Filter Form State
  const [filter, setFilter] = useState<ReportFilter>({});

  // Dropdown options
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [brands, setBrands] = useState<BrandOption[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);

  // Report Data State
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSummaryLoading, setIsSummaryLoading] = useState<boolean>(false);
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Summary Metrics State (from real DB)
  const [summaryMetrics, setSummaryMetrics] = useState<ReportSummaryMetrics | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(15);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalElements, setTotalElements] = useState<number>(0);

  // Datasets per category
  const [salesData, setSalesData] = useState<SalesReportItem[]>([]);
  const [purchaseData, setPurchaseData] = useState<PurchaseReportItem[]>([]);
  const [stockData, setStockData] = useState<StockReportItem[]>([]);
  const [productData, setProductData] = useState<Product[]>([]);
  const [customerData, setCustomerData] = useState<CustomerOutstandingItem[]>([]);
  const [supplierData, setSupplierData] = useState<SupplierOutstandingItem[]>([]);
  const [paymentData, setPaymentData] = useState<PaymentResponse[]>([]);
  const [expenseData, setExpenseData] = useState<ExpenseReportItem[]>([]);
  const [profitData, setProfitData] = useState<ProfitReportResponse | null>(null);
  const [invoiceData, setInvoiceData] = useState<SaleResponse[]>([]);

  // Sales, Purchase & Stock Multi-view Modes
  const [salesViewMode, setSalesViewMode] = useState<'ITEMIZED' | 'PRODUCT' | 'TREND'>('ITEMIZED');
  const [purchaseViewMode, setPurchaseViewMode] = useState<'ITEMIZED' | 'SUPPLIER' | 'PRODUCT'>('ITEMIZED');
  const [stockViewMode, setStockViewMode] = useState<'ALL' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'CATEGORY' | 'BRAND' | 'MOVEMENTS'>('ALL');
  const [movementData, setMovementData] = useState<StockMovement[]>([]);

  // Load dropdown metadata once
  useEffect(() => {
    const loadMetadata = async () => {
      try {
        const [prodRes, catRes, brandRes, suppRes, custRes] = await Promise.allSettled([
          productService.getProducts({ size: 100 }),
          productService.getCategories(),
          brandService.getBrands({ size: 100 }),
          purchaseService.getSuppliers(),
          saleService.getCustomers(),
        ]);
        if (prodRes.status === 'fulfilled' && prodRes.value?.content) setProducts(prodRes.value.content);
        if (catRes.status === 'fulfilled' && Array.isArray(catRes.value)) setCategories(catRes.value);
        if (brandRes.status === 'fulfilled' && brandRes.value?.content) setBrands(brandRes.value.content);
        if (suppRes.status === 'fulfilled' && Array.isArray(suppRes.value)) setSuppliers(suppRes.value);
        if (custRes.status === 'fulfilled' && Array.isArray(custRes.value)) setCustomers(custRes.value);
      } catch (err) {
        console.error('Failed to load filter metadata:', err);
      }
    };
    loadMetadata();
  }, []);

  // Fetch summary metrics (for top cards)
  const loadSummaryMetrics = useCallback(async () => {
    setIsSummaryLoading(true);
    try {
      const data = await reportService.getReportSummary(filter);
      setSummaryMetrics(data);
    } catch (err) {
      console.error('Failed to load report summary metrics:', err);
    } finally {
      setIsSummaryLoading(false);
    }
  }, [filter]);

  // Load Active Report Data
  const loadReportData = useCallback(async (pageToLoad = currentPage, sizeToLoad = pageSize) => {
    setIsLoading(true);
    setErrorMsg(null);

    try {
      switch (activeCategory) {
        case 'SALES': {
          const res = await reportService.getSalesReport(filter, pageToLoad, sizeToLoad);
          setSalesData(res?.content || []);
          setTotalPages(res?.totalPages || 1);
          setTotalElements(res?.totalElements || 0);
          break;
        }
        case 'PURCHASE': {
          const res = await reportService.getPurchaseReport(filter, pageToLoad, sizeToLoad);
          setPurchaseData(res?.content || []);
          setTotalPages(res?.totalPages || 1);
          setTotalElements(res?.totalElements || 0);
          break;
        }
        case 'STOCK': {
          if (stockViewMode === 'MOVEMENTS') {
            const res = await stockService.getStockMovements({
              page: pageToLoad,
              size: sizeToLoad,
              productId: filter.productId || undefined,
              movementType: filter.movementType || undefined,
              search: filter.search,
              startDate: filter.startDate,
              endDate: filter.endDate,
            });
            setMovementData(res?.content || []);
            setTotalPages(res?.totalPages || 1);
            setTotalElements(res?.totalElements || 0);
          } else {
            const res = await reportService.getStockReport(filter, pageToLoad, sizeToLoad);
            setStockData(res?.content || []);
            setTotalPages(res?.totalPages || 1);
            setTotalElements(res?.totalElements || 0);
          }
          break;
        }
        case 'PRODUCT': {
          const res = await productService.getProducts({
            page: pageToLoad,
            size: sizeToLoad,
            categoryId: filter.categoryId || undefined,
            brandId: filter.brandId || undefined,
            active: filter.includeInactive ? undefined : true,
          });
          setProductData(res?.content || []);
          setTotalPages(res?.totalPages || 1);
          setTotalElements(res?.totalElements || 0);
          break;
        }
        case 'CUSTOMER': {
          const res = await reportService.getCustomerOutstandingReport(filter, pageToLoad, sizeToLoad);
          setCustomerData(res?.content || []);
          setTotalPages(res?.totalPages || 1);
          setTotalElements(res?.totalElements || 0);
          break;
        }
        case 'SUPPLIER': {
          const res = await reportService.getSupplierOutstandingReport(filter, pageToLoad, sizeToLoad);
          setSupplierData(res?.content || []);
          setTotalPages(res?.totalPages || 1);
          setTotalElements(res?.totalElements || 0);
          break;
        }
        case 'PAYMENT': {
          const res = await paymentService.getPayments({
            page: pageToLoad,
            size: sizeToLoad,
            paymentMethod: filter.paymentMethod || undefined,
            startDate: filter.startDate,
            endDate: filter.endDate,
          });
          setPaymentData(res?.content || []);
          setTotalPages(res?.totalPages || 1);
          setTotalElements(res?.totalElements || 0);
          break;
        }
        case 'EXPENSE': {
          const res = await reportService.getExpenseReport(filter, pageToLoad, sizeToLoad);
          setExpenseData(res?.content || []);
          setTotalPages(res?.totalPages || 1);
          setTotalElements(res?.totalElements || 0);
          break;
        }
        case 'PROFIT': {
          const res = await reportService.getProfitReport(filter.startDate, filter.endDate);
          setProfitData(res);
          setTotalPages(1);
          setTotalElements(res?.items?.length || 0);
          break;
        }
        case 'INVOICE': {
          const res = await saleService.getSales({
            page: pageToLoad,
            size: sizeToLoad,
            customerId: filter.customerId || undefined,
            startDate: filter.startDate,
            endDate: filter.endDate,
            paymentStatus: (filter.paymentMethod as any) || undefined,
          });
          setInvoiceData(res?.content || []);
          setTotalPages(res?.totalPages || 1);
          setTotalElements(res?.totalElements || 0);
          break;
        }
      }
    } catch (err: unknown) {
      console.error('Failed to load report:', err);
      const msg =
        (err as { message?: string })?.message ||
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to retrieve report data from database';
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  }, [activeCategory, filter, currentPage, pageSize, stockViewMode]);

  // Refetch when category, filter, page, or view mode changes
  useEffect(() => {
    loadReportData(currentPage, pageSize);
  }, [activeCategory, currentPage, pageSize, stockViewMode, loadReportData]);

  useEffect(() => {
    loadSummaryMetrics();
  }, [loadSummaryMetrics]);

  const handleCategoryChange = (cat: ReportCategory) => {
    setActiveCategory(cat);
    setCurrentPage(0);
  };

  const handleSearch = () => {
    setCurrentPage(0);
    loadReportData(0, pageSize);
    loadSummaryMetrics();
  };

  const handleReset = () => {
    setFilter({});
    setCurrentPage(0);
  };

  // Export Trigger
  const handleExport = async (format: ExportFormat) => {
    try {
      setExportingFormat(format);
      setErrorMsg(null);
      // Map category to backend export ReportType
      const backendType: ReportType =
        activeCategory === 'CUSTOMER'
          ? 'CUSTOMER_OUTSTANDING'
          : activeCategory === 'SUPPLIER'
          ? 'SUPPLIER_OUTSTANDING'
          : activeCategory === 'PRODUCT'
          ? 'STOCK'
          : activeCategory === 'INVOICE'
          ? 'SALES'
          : (activeCategory as ReportType);

      await reportService.exportReport(backendType, format, filter);
    } catch (err: unknown) {
      console.error('Export failed:', err);
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        `Failed to generate ${format} export.`;
      setErrorMsg(msg);
    } finally {
      setExportingFormat(null);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const formatCurrency = (val: number | undefined | null) => {
    const num = val || 0;
    return `₹${Number(num).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  // ==========================================
  // AGGREGATIONS & SUB-METRICS (REAL DB DATA)
  // ==========================================
  const salesSubMetrics = React.useMemo(() => {
    const totalRevenue = salesData.reduce((acc, i) => acc + (Number(i.total) || 0), 0);
    const totalItems = salesData.reduce((acc, i) => acc + (Number(i.quantity) || 0), 0);
    const totalDiscount = salesData.reduce((acc, i) => acc + (Number(i.discount) || 0), 0);
    const totalTax = salesData.reduce((acc, i) => acc + (Number(i.taxAmount) || 0), 0);
    const invoiceSet = new Set(salesData.map((i) => i.invoiceNumber).filter(Boolean));
    const invoiceCount = invoiceSet.size;
    const avgTicketSize = invoiceCount > 0 ? totalRevenue / invoiceCount : 0;

    return { totalRevenue, totalItems, totalDiscount, totalTax, invoiceCount, avgTicketSize };
  }, [salesData]);

  const productSalesData = React.useMemo<ProductSalesAggregate[]>(() => {
    const map = new Map<string, ProductSalesAggregate>();
    for (const item of salesData) {
      const key = item.productName || 'Unknown';
      const existing = map.get(key);
      if (existing) {
        existing.totalQuantity += Number(item.quantity) || 0;
        existing.totalRevenue += Number(item.total) || 0;
        existing.orderCount += 1;
      } else {
        map.set(key, {
          productName: item.productName || 'Unknown',
          categoryName: item.categoryName || '-',
          totalQuantity: Number(item.quantity) || 0,
          totalRevenue: Number(item.total) || 0,
          avgUnitPrice: Number(item.unitPrice) || 0,
          orderCount: 1,
        });
      }
    }
    return Array.from(map.values()).map((p) => ({
      ...p,
      avgUnitPrice: p.totalQuantity > 0 ? p.totalRevenue / p.totalQuantity : p.avgUnitPrice,
    }));
  }, [salesData]);

  const dailySalesData = React.useMemo<DailySalesTrend[]>(() => {
    const map = new Map<string, { invoiceSet: Set<string>; itemsSold: number; totalSales: number }>();
    for (const item of salesData) {
      const d = item.date || 'Unknown';
      const existing = map.get(d);
      if (existing) {
        if (item.invoiceNumber) existing.invoiceSet.add(item.invoiceNumber);
        existing.itemsSold += Number(item.quantity) || 0;
        existing.totalSales += Number(item.total) || 0;
      } else {
        const invoiceSet = new Set<string>();
        if (item.invoiceNumber) invoiceSet.add(item.invoiceNumber);
        map.set(d, {
          invoiceSet,
          itemsSold: Number(item.quantity) || 0,
          totalSales: Number(item.total) || 0,
        });
      }
    }
    return Array.from(map.entries())
      .map(([date, val]) => ({
        date,
        invoiceCount: val.invoiceSet.size,
        itemsSold: val.itemsSold,
        totalSales: val.totalSales,
      }))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [salesData]);

  const purchaseSubMetrics = React.useMemo(() => {
    const totalSpend = purchaseData.reduce((acc, i) => acc + (Number(i.total) || 0), 0);
    const totalItems = purchaseData.reduce((acc, i) => acc + (Number(i.quantity) || 0), 0);
    const totalDiscount = purchaseData.reduce((acc, i) => acc + (Number(i.discount) || 0), 0);
    const totalTax = purchaseData.reduce((acc, i) => acc + (Number(i.taxAmount) || 0), 0);
    const supplierSet = new Set(purchaseData.map((i) => i.supplierName).filter(Boolean));
    const supplierCount = supplierSet.size;

    return { totalSpend, totalItems, totalDiscount, totalTax, supplierCount };
  }, [purchaseData]);

  const supplierPurchaseData = React.useMemo<SupplierPurchaseAggregate[]>(() => {
    const map = new Map<string, SupplierPurchaseAggregate>();
    for (const item of purchaseData) {
      const key = item.supplierName || 'Unknown';
      const existing = map.get(key);
      if (existing) {
        existing.orderCount += 1;
        existing.totalQuantity += Number(item.quantity) || 0;
        existing.totalSpend += Number(item.total) || 0;
      } else {
        map.set(key, {
          supplierName: item.supplierName || 'Unknown',
          orderCount: 1,
          totalQuantity: Number(item.quantity) || 0,
          totalSpend: Number(item.total) || 0,
        });
      }
    }
    return Array.from(map.values());
  }, [purchaseData]);

  const productPurchaseData = React.useMemo<ProductPurchaseAggregate[]>(() => {
    const map = new Map<string, ProductPurchaseAggregate>();
    for (const item of purchaseData) {
      const key = item.productName || 'Unknown';
      const existing = map.get(key);
      if (existing) {
        existing.totalQuantity += Number(item.quantity) || 0;
        existing.totalSpend += Number(item.total) || 0;
      } else {
        map.set(key, {
          productName: item.productName || 'Unknown',
          categoryName: item.categoryName || '-',
          totalQuantity: Number(item.quantity) || 0,
          totalSpend: Number(item.total) || 0,
          avgUnitPrice: Number(item.unitPrice) || 0,
        });
      }
    }
    return Array.from(map.values()).map((p) => ({
      ...p,
      avgUnitPrice: p.totalQuantity > 0 ? p.totalSpend / p.totalQuantity : p.avgUnitPrice,
    }));
  }, [purchaseData]);

  const productSalesColumns: Column<ProductSalesAggregate>[] = [
    { key: 'productName', header: 'Product Name', render: (i) => <span className="font-bold text-slate-900 text-xs">{i.productName}</span> },
    { key: 'categoryName', header: 'Category', render: (i) => <span className="text-slate-500 text-xs">{i.categoryName}</span> },
    { key: 'totalQuantity', header: 'Units Sold', align: 'right', render: (i) => <span className="font-bold text-indigo-600 text-xs">{i.totalQuantity}</span> },
    { key: 'avgUnitPrice', header: 'Avg Selling Rate', align: 'right', render: (i) => <span className="text-xs">{formatCurrency(i.avgUnitPrice)}</span> },
    { key: 'totalRevenue', header: 'Total Revenue', align: 'right', render: (i) => <span className="font-bold text-slate-900 text-xs">{formatCurrency(i.totalRevenue)}</span> },
    { key: 'orderCount', header: 'Txn Count', align: 'right', render: (i) => <span className="text-slate-600 text-xs">{i.orderCount}</span> },
  ];

  const dailySalesColumns: Column<DailySalesTrend>[] = [
    { key: 'date', header: 'Date', render: (i) => <span className="font-bold text-slate-800 text-xs font-mono">{i.date}</span> },
    { key: 'invoiceCount', header: 'Invoices Count', align: 'right', render: (i) => <span className="font-semibold text-slate-700 text-xs">{i.invoiceCount}</span> },
    { key: 'itemsSold', header: 'Units Sold', align: 'right', render: (i) => <span className="font-bold text-indigo-600 text-xs">{i.itemsSold}</span> },
    { key: 'totalSales', header: 'Total Sales Revenue', align: 'right', render: (i) => <span className="font-bold text-emerald-700 text-xs">{formatCurrency(i.totalSales)}</span> },
  ];

  const supplierPurchaseColumns: Column<SupplierPurchaseAggregate>[] = [
    { key: 'supplierName', header: 'Supplier Name', render: (i) => <span className="font-bold text-slate-900 text-xs">{i.supplierName}</span> },
    { key: 'orderCount', header: 'Invoices Count', align: 'right', render: (i) => <span className="text-slate-600 text-xs">{i.orderCount}</span> },
    { key: 'totalQuantity', header: 'Units Procured', align: 'right', render: (i) => <span className="font-bold text-sky-600 text-xs">{i.totalQuantity}</span> },
    { key: 'totalSpend', header: 'Total Spend', align: 'right', render: (i) => <span className="font-bold text-slate-900 text-xs">{formatCurrency(i.totalSpend)}</span> },
  ];

  const productPurchaseColumns: Column<ProductPurchaseAggregate>[] = [
    { key: 'productName', header: 'Product Name', render: (i) => <span className="font-bold text-slate-900 text-xs">{i.productName}</span> },
    { key: 'categoryName', header: 'Category', render: (i) => <span className="text-slate-500 text-xs">{i.categoryName}</span> },
    { key: 'totalQuantity', header: 'Units Procured', align: 'right', render: (i) => <span className="font-bold text-sky-600 text-xs">{i.totalQuantity}</span> },
    { key: 'avgUnitPrice', header: 'Avg Cost Rate', align: 'right', render: (i) => <span className="text-xs">{formatCurrency(i.avgUnitPrice)}</span> },
    { key: 'totalSpend', header: 'Total Spend', align: 'right', render: (i) => <span className="font-bold text-slate-900 text-xs">{formatCurrency(i.totalSpend)}</span> },
  ];

  // Stock Sub-Metrics & Aggregations
  const stockSubMetrics = React.useMemo(() => {
    const totalCostValuation = stockData.reduce((acc, i) => acc + (Number(i.stockValueAtCost) || 0), 0);
    const totalRetailValuation = stockData.reduce((acc, i) => acc + (Number(i.stockValueAtRetail) || 0), 0);
    const totalQuantity = stockData.reduce((acc, i) => acc + (Number(i.currentStock) || 0), 0);
    const lowStockCount = stockData.filter((i) => i.status === 'LOW_STOCK').length;
    const outOfStockCount = stockData.filter((i) => i.status === 'OUT_OF_STOCK').length;
    const potentialProfit = Math.max(0, totalRetailValuation - totalCostValuation);
    const avgMargin = totalCostValuation > 0 ? (potentialProfit / totalCostValuation) * 100 : 0;

    return {
      totalCostValuation,
      totalRetailValuation,
      totalQuantity,
      lowStockCount,
      outOfStockCount,
      potentialProfit,
      avgMargin,
    };
  }, [stockData]);

  const filteredStockData = React.useMemo(() => {
    if (stockViewMode === 'LOW_STOCK') {
      return stockData.filter((i) => i.status === 'LOW_STOCK' || (Number(i.currentStock) <= Number(i.minimumStock) && Number(i.currentStock) > 0));
    }
    if (stockViewMode === 'OUT_OF_STOCK') {
      return stockData.filter((i) => i.status === 'OUT_OF_STOCK' || Number(i.currentStock) <= 0);
    }
    return stockData;
  }, [stockData, stockViewMode]);

  const categoryStockData = React.useMemo<CategoryStockAggregate[]>(() => {
    const map = new Map<string, CategoryStockAggregate>();
    for (const item of stockData) {
      const cat = item.categoryName || 'Uncategorized';
      const existing = map.get(cat);
      if (existing) {
        existing.productCount += 1;
        existing.totalQuantity += Number(item.currentStock) || 0;
        existing.totalValuationAtCost += Number(item.stockValueAtCost) || 0;
        existing.totalValuationAtRetail += Number(item.stockValueAtRetail) || 0;
        if (item.status === 'LOW_STOCK' || item.status === 'OUT_OF_STOCK') existing.lowStockCount += 1;
      } else {
        map.set(cat, {
          categoryName: cat,
          productCount: 1,
          totalQuantity: Number(item.currentStock) || 0,
          totalValuationAtCost: Number(item.stockValueAtCost) || 0,
          totalValuationAtRetail: Number(item.stockValueAtRetail) || 0,
          lowStockCount: (item.status === 'LOW_STOCK' || item.status === 'OUT_OF_STOCK') ? 1 : 0,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.totalValuationAtCost - a.totalValuationAtCost);
  }, [stockData]);

  const brandStockData = React.useMemo<BrandStockAggregate[]>(() => {
    const map = new Map<string, BrandStockAggregate>();
    for (const item of stockData) {
      const br = item.brandName || 'No Brand';
      const existing = map.get(br);
      if (existing) {
        existing.productCount += 1;
        existing.totalQuantity += Number(item.currentStock) || 0;
        existing.totalValuationAtCost += Number(item.stockValueAtCost) || 0;
        existing.totalValuationAtRetail += Number(item.stockValueAtRetail) || 0;
      } else {
        map.set(br, {
          brandName: br,
          productCount: 1,
          totalQuantity: Number(item.currentStock) || 0,
          totalValuationAtCost: Number(item.stockValueAtCost) || 0,
          totalValuationAtRetail: Number(item.stockValueAtRetail) || 0,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.totalValuationAtCost - a.totalValuationAtCost);
  }, [stockData]);

  const categoryStockColumns: Column<CategoryStockAggregate>[] = [
    { key: 'categoryName', header: 'Category Name', render: (c) => <span className="font-bold text-slate-900 text-xs">{c.categoryName}</span> },
    { key: 'productCount', header: 'Products', align: 'right', render: (c) => <span className="text-slate-700 text-xs font-semibold">{c.productCount}</span> },
    { key: 'totalQuantity', header: 'Units in Stock', align: 'right', render: (c) => <span className="font-bold text-indigo-600 text-xs">{c.totalQuantity}</span> },
    { key: 'totalValuationAtCost', header: 'Valuation (Cost)', align: 'right', render: (c) => <span className="font-semibold text-slate-800 text-xs">{formatCurrency(c.totalValuationAtCost)}</span> },
    { key: 'totalValuationAtRetail', header: 'Valuation (Retail)', align: 'right', render: (c) => <span className="font-bold text-indigo-700 text-xs">{formatCurrency(c.totalValuationAtRetail)}</span> },
    {
      key: 'lowStockCount',
      header: 'Alert Status',
      align: 'center',
      render: (c) => (
        c.lowStockCount > 0 ? (
          <Badge variant="warning">{c.lowStockCount} Reorder Items</Badge>
        ) : (
          <Badge variant="success">Stock Healthy</Badge>
        )
      ),
    },
  ];

  const brandStockColumns: Column<BrandStockAggregate>[] = [
    { key: 'brandName', header: 'Brand Name', render: (b) => <span className="font-bold text-slate-900 text-xs">{b.brandName}</span> },
    { key: 'productCount', header: 'Products', align: 'right', render: (b) => <span className="text-slate-700 text-xs font-semibold">{b.productCount}</span> },
    { key: 'totalQuantity', header: 'Units in Stock', align: 'right', render: (b) => <span className="font-bold text-indigo-600 text-xs">{b.totalQuantity}</span> },
    { key: 'totalValuationAtCost', header: 'Valuation (Cost)', align: 'right', render: (b) => <span className="font-semibold text-slate-800 text-xs">{formatCurrency(b.totalValuationAtCost)}</span> },
    { key: 'totalValuationAtRetail', header: 'Valuation (Retail)', align: 'right', render: (b) => <span className="font-bold text-indigo-700 text-xs">{formatCurrency(b.totalValuationAtRetail)}</span> },
  ];

  const stockMovementColumns: Column<StockMovement>[] = [
    { key: 'createdAt', header: 'Date & Time', render: (m) => <span className="text-slate-600 text-xs font-mono">{m.createdAt}</span> },
    { key: 'productName', header: 'Product Name', render: (m) => <span className="font-bold text-slate-900 text-xs">{m.productName}</span> },
    { key: 'productSku', header: 'SKU', render: (m) => <span className="font-mono text-xs text-slate-500 font-semibold">{m.productSku}</span> },
    {
      key: 'movementType',
      header: 'Type',
      align: 'center',
      render: (m) => (
        <Badge variant={
          ['PURCHASE', 'ADJUSTMENT_IN', 'TRANSFER_IN', 'SALES_RETURN', 'OPENING_STOCK'].includes(m.movementType)
            ? 'success'
            : ['SALE', 'PURCHASE_RETURN', 'DAMAGE', 'ADJUSTMENT_OUT', 'TRANSFER_OUT'].includes(m.movementType)
            ? 'danger'
            : 'warning'
        }>
          {m.movementType}
        </Badge>
      ),
    },
    {
      key: 'quantity',
      header: 'Qty Change',
      align: 'right',
      render: (m) => (
        <span className={`font-bold text-xs ${m.quantity > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
          {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
        </span>
      ),
    },
    { key: 'previousStock', header: 'Prev', align: 'right', render: (m) => <span className="text-slate-400 text-xs">{m.previousStock}</span> },
    { key: 'newStock', header: 'Balance', align: 'right', render: (m) => <span className="font-bold text-slate-900 text-xs">{m.newStock}</span> },
    { key: 'referenceType', header: 'Reference', render: (m) => <span className="text-xs text-slate-600 font-mono">{m.referenceType} #{m.referenceId || '-'}</span> },
    { key: 'remarks', header: 'Remarks', render: (m) => <span className="text-xs text-slate-500 max-w-xs truncate">{m.remarks || '-'}</span> },
    { key: 'createdBy', header: 'Staff', render: (m) => <span className="text-xs text-slate-500">{m.createdBy}</span> },
  ];

  // ==========================================
  // TABLE COLUMN DEFINITIONS
  // ==========================================
  const salesColumns: Column<SalesReportItem>[] = [
    { key: 'invoiceNumber', header: 'Invoice #', render: (i) => <span className="font-semibold text-slate-800 font-mono text-xs">{i.invoiceNumber}</span> },
    { key: 'date', header: 'Date', render: (i) => <span className="text-slate-600 text-xs">{i.date}</span> },
    { key: 'customerName', header: 'Customer', render: (i) => <span className="text-slate-800 font-medium text-xs">{i.customerName}</span> },
    { key: 'productName', header: 'Product', render: (i) => <span className="font-medium text-slate-900 text-xs">{i.productName}</span> },
    { key: 'categoryName', header: 'Category', render: (i) => <span className="text-slate-500 text-xs">{i.categoryName}</span> },
    { key: 'quantity', header: 'Qty', align: 'right', render: (i) => <span className="font-bold text-slate-800 text-xs">{i.quantity}</span> },
    { key: 'unitPrice', header: 'Rate', align: 'right', render: (i) => <span className="text-xs">{formatCurrency(i.unitPrice)}</span> },
    { key: 'discount', header: 'Disc', align: 'right', render: (i) => <span className="text-xs text-rose-600">{formatCurrency(i.discount)}</span> },
    { key: 'taxAmount', header: 'Tax', align: 'right', render: (i) => <span className="text-xs">{formatCurrency(i.taxAmount)}</span> },
    { key: 'total', header: 'Grand Total', align: 'right', render: (i) => <span className="font-bold text-indigo-700 text-xs">{formatCurrency(i.total)}</span> },
    {
      key: 'paymentStatus',
      header: 'Status',
      align: 'center',
      render: (i) => (
        <Badge variant={i.paymentStatus === 'PAID' ? 'success' : i.paymentStatus === 'PARTIAL' ? 'warning' : 'danger'}>
          {i.paymentStatus}
        </Badge>
      ),
    },
  ];

  const purchaseColumns: Column<PurchaseReportItem>[] = [
    { key: 'invoiceNumber', header: 'Purchase #', render: (i) => <span className="font-semibold text-slate-800 font-mono text-xs">{i.invoiceNumber}</span> },
    { key: 'date', header: 'Date', render: (i) => <span className="text-slate-600 text-xs">{i.date}</span> },
    { key: 'supplierName', header: 'Supplier', render: (i) => <span className="text-slate-800 font-medium text-xs">{i.supplierName}</span> },
    { key: 'productName', header: 'Product', render: (i) => <span className="font-medium text-slate-900 text-xs">{i.productName}</span> },
    { key: 'categoryName', header: 'Category', render: (i) => <span className="text-slate-500 text-xs">{i.categoryName}</span> },
    { key: 'quantity', header: 'Qty', align: 'right', render: (i) => <span className="font-bold text-slate-800 text-xs">{i.quantity}</span> },
    { key: 'unitPrice', header: 'Cost Price', align: 'right', render: (i) => <span className="text-xs">{formatCurrency(i.unitPrice)}</span> },
    { key: 'discount', header: 'Disc', align: 'right', render: (i) => <span className="text-xs text-rose-600">{formatCurrency(i.discount)}</span> },
    { key: 'taxAmount', header: 'Tax', align: 'right', render: (i) => <span className="text-xs">{formatCurrency(i.taxAmount)}</span> },
    { key: 'total', header: 'Total', align: 'right', render: (i) => <span className="font-bold text-sky-700 text-xs">{formatCurrency(i.total)}</span> },
    {
      key: 'paymentStatus',
      header: 'Status',
      align: 'center',
      render: (i) => (
        <Badge variant={i.paymentStatus === 'PAID' ? 'success' : i.paymentStatus === 'PARTIAL' ? 'warning' : 'danger'}>
          {i.paymentStatus}
        </Badge>
      ),
    },
  ];

  const stockColumns: Column<StockReportItem>[] = [
    { key: 'sku', header: 'SKU', render: (i) => <span className="font-mono text-xs font-semibold text-slate-700">{i.sku}</span> },
    { key: 'productName', header: 'Product Name', render: (i) => <span className="font-medium text-slate-900 text-xs">{i.productName}</span> },
    { key: 'categoryName', header: 'Category', render: (i) => <span className="text-slate-600 text-xs">{i.categoryName}</span> },
    { key: 'brandName', header: 'Brand', render: (i) => <span className="text-slate-500 text-xs">{i.brandName}</span> },
    { key: 'unitName', header: 'Unit', align: 'center', render: (i) => <span className="text-xs text-slate-500">{i.unitName}</span> },
    {
      key: 'currentStock',
      header: 'Current Stock',
      align: 'right',
      render: (i) => (
        <span
          className={`font-bold text-xs ${
            i.currentStock <= 0
              ? 'text-rose-600'
              : i.currentStock <= i.minimumStock
              ? 'text-amber-600'
              : 'text-slate-800'
          }`}
        >
          {i.currentStock}
        </span>
      ),
    },
    { key: 'minimumStock', header: 'Min Stock', align: 'right', render: (i) => <span className="text-slate-400 text-xs">{i.minimumStock}</span> },
    { key: 'purchasePrice', header: 'Cost', align: 'right', render: (i) => <span className="text-xs">{formatCurrency(i.purchasePrice)}</span> },
    { key: 'sellingPrice', header: 'Selling', align: 'right', render: (i) => <span className="text-xs">{formatCurrency(i.sellingPrice)}</span> },
    { key: 'stockValueAtCost', header: 'Valuation (Cost)', align: 'right', render: (i) => <span className="font-semibold text-slate-800 text-xs">{formatCurrency(i.stockValueAtCost)}</span> },
    { key: 'stockValueAtRetail', header: 'Valuation (Retail)', align: 'right', render: (i) => <span className="font-semibold text-indigo-700 text-xs">{formatCurrency(i.stockValueAtRetail)}</span> },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      render: (i) => (
        <Badge variant={i.status === 'IN_STOCK' ? 'success' : i.status === 'LOW_STOCK' ? 'warning' : 'danger'}>
          {i.status.replace('_', ' ')}
        </Badge>
      ),
    },
  ];

  const productColumns: Column<Product>[] = [
    { key: 'sku', header: 'SKU', render: (p) => <span className="font-mono text-xs font-semibold text-slate-700">{p.sku}</span> },
    { key: 'barcode', header: 'Barcode', render: (p) => <span className="font-mono text-xs text-slate-500">{p.barcode || '-'}</span> },
    { key: 'name', header: 'Product Name', render: (p) => <span className="font-bold text-slate-900 text-xs">{p.name}</span> },
    { key: 'categoryName', header: 'Category', render: (p) => <span className="text-slate-600 text-xs">{p.categoryName || '-'}</span> },
    { key: 'brandName', header: 'Brand', render: (p) => <span className="text-slate-500 text-xs">{p.brandName || '-'}</span> },
    { key: 'purchasePrice', header: 'Cost Price', align: 'right', render: (p) => <span className="text-xs">{formatCurrency(p.purchasePrice)}</span> },
    { key: 'sellingPrice', header: 'Selling Price', align: 'right', render: (p) => <span className="text-xs font-semibold text-slate-900">{formatCurrency(p.sellingPrice)}</span> },
    { key: 'currentStock', header: 'Current Stock', align: 'right', render: (p) => <span className="text-xs font-bold text-slate-800">{p.currentStock}</span> },
    {
      key: 'active',
      header: 'Status',
      align: 'center',
      render: (p) => <Badge variant={p.active ? 'success' : 'neutral'}>{p.active ? 'ACTIVE' : 'INACTIVE'}</Badge>,
    },
  ];

  const customerColumns: Column<CustomerOutstandingItem>[] = [
    { key: 'customerId', header: 'ID', render: (c) => <span className="font-mono text-xs text-slate-500">#{c.customerId}</span> },
    { key: 'customerName', header: 'Customer Name', render: (c) => <span className="font-bold text-slate-900 text-xs">{c.customerName}</span> },
    { key: 'phone', header: 'Phone', render: (c) => <span className="text-xs text-slate-600 font-mono">{c.phone}</span> },
    { key: 'totalSales', header: 'Total Invoiced', align: 'right', render: (c) => <span className="text-xs">{formatCurrency(c.totalSales)}</span> },
    { key: 'totalPaid', header: 'Total Settled', align: 'right', render: (c) => <span className="text-xs text-slate-600">{formatCurrency(c.totalPaid)}</span> },
    {
      key: 'outstandingBalance',
      header: 'Outstanding Balance',
      align: 'right',
      render: (c) => (
        <span className={`font-bold text-xs ${c.outstandingBalance > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
          {formatCurrency(c.outstandingBalance)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      render: (c) => (
        <Badge variant={c.status === 'SETTLED' ? 'success' : 'danger'}>
          {c.status}
        </Badge>
      ),
    },
  ];

  const supplierColumns: Column<SupplierOutstandingItem>[] = [
    { key: 'supplierId', header: 'ID', render: (s) => <span className="font-mono text-xs text-slate-500">#{s.supplierId}</span> },
    { key: 'supplierName', header: 'Supplier Name', render: (s) => <span className="font-bold text-slate-900 text-xs">{s.supplierName}</span> },
    { key: 'companyName', header: 'Company', render: (s) => <span className="text-xs text-slate-600">{s.companyName}</span> },
    { key: 'phone', header: 'Phone', render: (s) => <span className="text-xs text-slate-500 font-mono">{s.phone}</span> },
    { key: 'totalPurchases', header: 'Total Purchases', align: 'right', render: (s) => <span className="text-xs">{formatCurrency(s.totalPurchases)}</span> },
    { key: 'totalPaid', header: 'Total Paid', align: 'right', render: (s) => <span className="text-xs text-slate-600">{formatCurrency(s.totalPaid)}</span> },
    {
      key: 'outstandingBalance',
      header: 'Payable Due',
      align: 'right',
      render: (s) => (
        <span className={`font-bold text-xs ${s.outstandingBalance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
          {formatCurrency(s.outstandingBalance)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      render: (s) => (
        <Badge variant={s.status === 'SETTLED' ? 'success' : 'warning'}>
          {s.status}
        </Badge>
      ),
    },
  ];

  const paymentColumns: Column<PaymentResponse>[] = [
    { key: 'paymentNumber', header: 'Payment #', render: (p) => <span className="font-mono text-xs font-bold text-slate-800">{p.paymentNumber}</span> },
    { key: 'paymentDate', header: 'Date', render: (p) => <span className="text-slate-600 text-xs">{p.paymentDate}</span> },
    { key: 'referenceType', header: 'Type', render: (p) => <span className="text-xs font-medium text-slate-700">{p.referenceType} #{p.referenceId}</span> },
    { key: 'paymentMethod', header: 'Mode', align: 'center', render: (p) => <Badge variant="neutral">{p.paymentMethod}</Badge> },
    { key: 'amount', header: 'Amount', align: 'right', render: (p) => <span className="font-bold text-slate-900 text-xs">{formatCurrency(p.amount)}</span> },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      render: (p) => <Badge variant={p.status === 'PAID' ? 'success' : 'warning'}>{p.status}</Badge>,
    },
  ];

  const expenseColumns: Column<ExpenseReportItem>[] = [
    { key: 'date', header: 'Date', render: (e) => <span className="font-medium text-slate-700 text-xs">{e.date}</span> },
    { key: 'categoryName', header: 'Category', render: (e) => <span className="font-bold text-slate-800 text-xs">{e.categoryName}</span> },
    { key: 'description', header: 'Description', render: (e) => <span className="text-slate-600 text-xs">{e.description || '-'}</span> },
    { key: 'referenceNumber', header: 'Ref #', render: (e) => <span className="font-mono text-xs text-slate-500">{e.referenceNumber || '-'}</span> },
    { key: 'paymentMethod', header: 'Method', align: 'center', render: (e) => <Badge variant="neutral">{e.paymentMethod}</Badge> },
    { key: 'amount', header: 'Amount', align: 'right', render: (e) => <span className="font-bold text-rose-600 text-xs">{formatCurrency(e.amount)}</span> },
    { key: 'createdBy', header: 'Created By', render: (e) => <span className="text-xs text-slate-500">{e.createdBy}</span> },
  ];

  const profitColumns: Column<{ date: string; salesAmount: number; cogsAmount: number; grossProfit: number; expenseAmount: number; netProfit: number }>[] = [
    { key: 'date', header: 'Date', render: (p) => <span className="font-medium text-slate-800 text-xs">{p.date}</span> },
    { key: 'salesAmount', header: 'Gross Sales', align: 'right', render: (p) => <span className="font-semibold text-slate-800 text-xs">{formatCurrency(p.salesAmount)}</span> },
    { key: 'cogsAmount', header: 'COGS', align: 'right', render: (p) => <span className="text-slate-600 text-xs">{formatCurrency(p.cogsAmount)}</span> },
    {
      key: 'grossProfit',
      header: 'Gross Profit',
      align: 'right',
      render: (p) => (
        <span className={`font-semibold text-xs ${p.grossProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
          {formatCurrency(p.grossProfit)}
        </span>
      ),
    },
    { key: 'expenseAmount', header: 'Operating Expenses', align: 'right', render: (p) => <span className="text-rose-600 text-xs">{formatCurrency(p.expenseAmount)}</span> },
    {
      key: 'netProfit',
      header: 'Net Profit',
      align: 'right',
      render: (p) => (
        <span className={`font-bold text-xs ${p.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
          {formatCurrency(p.netProfit)}
        </span>
      ),
    },
  ];

  const invoiceColumns: Column<SaleResponse>[] = [
    { key: 'invoiceNumber', header: 'Invoice #', render: (inv) => <span className="font-mono font-bold text-xs text-indigo-700">{inv.invoiceNumber}</span> },
    { key: 'saleDate', header: 'Date', render: (inv) => <span className="text-slate-600 text-xs">{inv.saleDate}</span> },
    { key: 'customerName', header: 'Customer', render: (inv) => <span className="font-medium text-slate-800 text-xs">{inv.customerName || 'Walk-in Customer'}</span> },
    { key: 'grandTotal', header: 'Total', align: 'right', render: (inv) => <span className="font-bold text-slate-900 text-xs">{formatCurrency(inv.grandTotal)}</span> },
    { key: 'paymentMethod', header: 'Payment Mode', align: 'center', render: (inv) => <Badge variant="neutral">{inv.paymentMethod || 'CASH'}</Badge> },
    {
      key: 'paymentStatus',
      header: 'Status',
      align: 'center',
      render: (inv) => <Badge variant={inv.paymentStatus === 'PAID' ? 'success' : 'warning'}>{inv.paymentStatus}</Badge>,
    },
    {
      key: 'id',
      header: 'Actions',
      align: 'right',
      render: (inv) => (
        <div className="flex items-center justify-end gap-1.5 no-print">
          <button
            type="button"
            onClick={() => navigate(`/sales/${inv.id}/invoice`)}
            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
            title="View Invoice"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => invoiceService.downloadSalesInvoicePdf(inv.id, inv.invoiceNumber)}
            className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
            title="Download Jasper PDF"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const currentCategoryConfig =
    REPORT_CATEGORIES.find((c) => c.category === activeCategory) || REPORT_CATEGORIES[0];

  return (
    <div className="space-y-6">
      {/* 1. Top Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-slate-200 no-print">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/20">
              <FileText className="w-5 h-5" />
            </span>
            Reports & Business Analytics
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Real-time financial performance, inventory movement, and audit ledgers.
          </p>
        </div>

        {/* Global Export & Print Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition shadow-2xs"
            title="Print this report cleanly on A4 or receipt paper"
          >
            <Printer className="w-3.5 h-3.5 text-slate-600" />
            <span>Print</span>
          </button>

          <button
            type="button"
            onClick={() => handleExport('PDF')}
            disabled={exportingFormat !== null || isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 transition shadow-2xs disabled:opacity-50"
            title="Download PDF document"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>PDF</span>
          </button>

          <button
            type="button"
            onClick={() => handleExport('EXCEL')}
            disabled={exportingFormat !== null || isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl hover:bg-emerald-100 transition shadow-2xs disabled:opacity-50"
            title="Download Excel (.xlsx) workbook"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Excel</span>
          </button>

          <button
            type="button"
            onClick={() => handleExport('CSV')}
            disabled={exportingFormat !== null || isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-xl hover:bg-slate-200 transition shadow-2xs disabled:opacity-50"
            title="Download CSV raw dataset"
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* 2. 10 Category Navigation Buttons */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-2 shadow-xs overflow-x-auto no-print">
        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-1.5 min-w-max sm:min-w-0">
          {REPORT_CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.category;
            return (
              <button
                key={cat.category}
                type="button"
                onClick={() => handleCategoryChange(cat.category)}
                className={`flex flex-col items-center justify-center p-2.5 rounded-xl text-center transition-all ${
                  isActive
                    ? 'bg-indigo-600 text-white font-bold shadow-sm shadow-indigo-600/30'
                    : 'bg-slate-50/70 hover:bg-slate-100 text-slate-700 font-semibold border border-slate-200/60'
                }`}
              >
                <span className={`p-1.5 rounded-lg mb-1 ${isActive ? 'bg-white/20 text-white' : 'text-indigo-600'}`}>
                  {cat.icon}
                </span>
                <span className="text-[11px] tracking-tight leading-tight whitespace-nowrap">
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Summary Cards Section (Real DB metrics) */}
      <div className="no-print">
        <ReportSummaryCards metrics={summaryMetrics} isLoading={isSummaryLoading} />
      </div>

      {/* 4. Common Filter Component Section */}
      <div className="no-print">
        <ReportFilterBar
          category={activeCategory}
          filter={filter}
          onFilterChange={setFilter}
          onSearch={handleSearch}
          onReset={handleReset}
          isLoading={isLoading}
          products={products}
          categories={categories}
          brands={brands}
          suppliers={suppliers}
          customers={customers}
        />
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50 text-rose-700 text-sm flex items-start gap-3 no-print">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
          <div className="flex-1">
            <h4 className="font-bold text-rose-900">Report Error</h4>
            <p className="mt-0.5 text-xs">{errorMsg}</p>
          </div>
          <button
            onClick={() => setErrorMsg(null)}
            className="text-xs font-semibold underline text-rose-800 hover:text-rose-950"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 5. Print-Only Report Header */}
      <div className="hidden print:block pb-4 mb-4 border-b-2 border-slate-900">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-xl font-black uppercase text-slate-900">
              Small Business Retail Store
            </h2>
            <p className="text-xs text-slate-600">Official Business Statement</p>
          </div>
          <div className="text-right text-xs text-slate-600">
            <p className="font-bold text-slate-900 uppercase">{currentCategoryConfig.label}</p>
            <p>Printed on: {new Date().toLocaleString('en-IN')}</p>
            {filter.startDate && filter.endDate && (
              <p className="font-mono text-[11px]">Period: {filter.startDate} to {filter.endDate}</p>
            )}
          </div>
        </div>
      </div>

      {/* 6. Main Report Screen Table */}
      <div className="space-y-4">
        {/* Sales Table with Sub-Metrics and View Mode Controls */}
        {activeCategory === 'SALES' && (
          <div className="space-y-4">
            {/* Sales Sub-Metrics Mini-KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 no-print">
              <div className="p-3 bg-indigo-50/70 rounded-xl border border-indigo-100 flex flex-col justify-between shadow-2xs">
                <span className="text-[11px] font-semibold text-indigo-900 uppercase tracking-wider">Gross Sales</span>
                <span className="text-base font-black text-indigo-700 mt-1">{formatCurrency(salesSubMetrics.totalRevenue)}</span>
              </div>
              <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/80 flex flex-col justify-between shadow-2xs">
                <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">Units Sold</span>
                <span className="text-base font-bold text-slate-900 mt-1">{salesSubMetrics.totalItems}</span>
              </div>
              <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/80 flex flex-col justify-between shadow-2xs">
                <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">Invoices</span>
                <span className="text-base font-bold text-slate-900 mt-1">{salesSubMetrics.invoiceCount}</span>
              </div>
              <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/80 flex flex-col justify-between shadow-2xs">
                <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">Avg Order Value</span>
                <span className="text-base font-bold text-slate-900 mt-1">{formatCurrency(salesSubMetrics.avgTicketSize)}</span>
              </div>
              <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/80 flex flex-col justify-between shadow-2xs">
                <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">GST Collected</span>
                <span className="text-base font-bold text-slate-900 mt-1">{formatCurrency(salesSubMetrics.totalTax)}</span>
              </div>
              <div className="p-3 bg-rose-50/70 rounded-xl border border-rose-100 flex flex-col justify-between shadow-2xs">
                <span className="text-[11px] font-semibold text-rose-900 uppercase tracking-wider">Discounts Given</span>
                <span className="text-base font-bold text-rose-700 mt-1">{formatCurrency(salesSubMetrics.totalDiscount)}</span>
              </div>
            </div>

            {/* Sales View Mode Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-200 no-print">
              <div className="flex items-center gap-1.5 p-1 bg-slate-100/80 rounded-xl border border-slate-200/80">
                <button
                  type="button"
                  onClick={() => setSalesViewMode('ITEMIZED')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    salesViewMode === 'ITEMIZED'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  <span>Itemized Transactions</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSalesViewMode('PRODUCT')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    salesViewMode === 'PRODUCT'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Product-Wise Sales</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSalesViewMode('TREND')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    salesViewMode === 'TREND'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Daily Sales Trend</span>
                </button>
              </div>

              <div className="text-xs text-slate-500 font-medium">
                {salesViewMode === 'ITEMIZED' && `Showing ${salesData.length} records`}
                {salesViewMode === 'PRODUCT' && `Aggregated by ${productSalesData.length} products`}
                {salesViewMode === 'TREND' && `Aggregated by ${dailySalesData.length} dates`}
              </div>
            </div>

            {/* Active Sales Table View */}
            {salesData.length === 0 && !isLoading ? (
              <EmptyState
                title="No Sales Records Found"
                description="No sales matching your chosen filters and date range were found. Try resetting filters."
                actionLabel="Reset Filters"
                onAction={handleReset}
              />
            ) : salesViewMode === 'ITEMIZED' ? (
              <Table
                columns={salesColumns}
                data={salesData}
                keyExtractor={(i) => i.id}
                isLoading={isLoading}
              />
            ) : salesViewMode === 'PRODUCT' ? (
              <Table
                columns={productSalesColumns}
                data={productSalesData}
                keyExtractor={(i) => i.productName}
                isLoading={isLoading}
              />
            ) : (
              <Table
                columns={dailySalesColumns}
                data={dailySalesData}
                keyExtractor={(i) => i.date}
                isLoading={isLoading}
              />
            )}
          </div>
        )}

        {/* Purchase Table with Sub-Metrics and View Mode Controls */}
        {activeCategory === 'PURCHASE' && (
          <div className="space-y-4">
            {/* Purchase Sub-Metrics Mini-KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 no-print">
              <div className="p-3 bg-sky-50/70 rounded-xl border border-sky-100 flex flex-col justify-between shadow-2xs">
                <span className="text-[11px] font-semibold text-sky-900 uppercase tracking-wider">Total Purchases</span>
                <span className="text-base font-black text-sky-700 mt-1">{formatCurrency(purchaseSubMetrics.totalSpend)}</span>
              </div>
              <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/80 flex flex-col justify-between shadow-2xs">
                <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">Units Procured</span>
                <span className="text-base font-bold text-slate-900 mt-1">{purchaseSubMetrics.totalItems}</span>
              </div>
              <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/80 flex flex-col justify-between shadow-2xs">
                <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">Vendors</span>
                <span className="text-base font-bold text-slate-900 mt-1">{purchaseSubMetrics.supplierCount}</span>
              </div>
              <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/80 flex flex-col justify-between shadow-2xs">
                <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">Tax (GST) Paid</span>
                <span className="text-base font-bold text-slate-900 mt-1">{formatCurrency(purchaseSubMetrics.totalTax)}</span>
              </div>
              <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-100 flex flex-col justify-between shadow-2xs">
                <span className="text-[11px] font-semibold text-emerald-900 uppercase tracking-wider">Discounts Received</span>
                <span className="text-base font-bold text-emerald-700 mt-1">{formatCurrency(purchaseSubMetrics.totalDiscount)}</span>
              </div>
            </div>

            {/* Purchase View Mode Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-200 no-print">
              <div className="flex items-center gap-1.5 p-1 bg-slate-100/80 rounded-xl border border-slate-200/80">
                <button
                  type="button"
                  onClick={() => setPurchaseViewMode('ITEMIZED')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    purchaseViewMode === 'ITEMIZED'
                      ? 'bg-white text-sky-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  <span>Itemized Purchases</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPurchaseViewMode('SUPPLIER')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    purchaseViewMode === 'SUPPLIER'
                      ? 'bg-white text-sky-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Supplier-Wise Summary</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPurchaseViewMode('PRODUCT')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    purchaseViewMode === 'PRODUCT'
                      ? 'bg-white text-sky-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Product-Wise Procurement</span>
                </button>
              </div>

              <div className="text-xs text-slate-500 font-medium">
                {purchaseViewMode === 'ITEMIZED' && `Showing ${purchaseData.length} records`}
                {purchaseViewMode === 'SUPPLIER' && `Aggregated by ${supplierPurchaseData.length} suppliers`}
                {purchaseViewMode === 'PRODUCT' && `Aggregated by ${productPurchaseData.length} products`}
              </div>
            </div>

            {/* Active Purchase Table View */}
            {purchaseData.length === 0 && !isLoading ? (
              <EmptyState
                title="No Purchase Records Found"
                description="No procurement orders found for the specified filters."
                actionLabel="Reset Filters"
                onAction={handleReset}
              />
            ) : purchaseViewMode === 'ITEMIZED' ? (
              <Table
                columns={purchaseColumns}
                data={purchaseData}
                keyExtractor={(i) => i.id}
                isLoading={isLoading}
              />
            ) : purchaseViewMode === 'SUPPLIER' ? (
              <Table
                columns={supplierPurchaseColumns}
                data={supplierPurchaseData}
                keyExtractor={(i) => i.supplierName}
                isLoading={isLoading}
              />
            ) : (
              <Table
                columns={productPurchaseColumns}
                data={productPurchaseData}
                keyExtractor={(i) => i.productName}
                isLoading={isLoading}
              />
            )}
          </div>
        )}

        {/* Stock Table with Sub-Metrics and Multi-View Mode Controls */}
        {activeCategory === 'STOCK' && (
          <div className="space-y-4">
            {/* Stock Sub-Metrics Mini-KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 no-print">
              <div className="p-3 bg-indigo-50/70 rounded-xl border border-indigo-100 flex flex-col justify-between shadow-2xs">
                <span className="text-[11px] font-semibold text-indigo-900 uppercase tracking-wider">Valuation (Cost)</span>
                <span className="text-base font-black text-indigo-700 mt-1">{formatCurrency(stockSubMetrics.totalCostValuation)}</span>
              </div>
              <div className="p-3 bg-purple-50/70 rounded-xl border border-purple-100 flex flex-col justify-between shadow-2xs">
                <span className="text-[11px] font-semibold text-purple-900 uppercase tracking-wider">Valuation (Retail)</span>
                <span className="text-base font-black text-purple-700 mt-1">{formatCurrency(stockSubMetrics.totalRetailValuation)}</span>
              </div>
              <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-100 flex flex-col justify-between shadow-2xs">
                <span className="text-[11px] font-semibold text-emerald-900 uppercase tracking-wider">Potential Profit</span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-base font-black text-emerald-700">{formatCurrency(stockSubMetrics.potentialProfit)}</span>
                  <span className="text-[10px] font-bold text-emerald-600 font-mono">({stockSubMetrics.avgMargin.toFixed(0)}%)</span>
                </div>
              </div>
              <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/80 flex flex-col justify-between shadow-2xs">
                <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">Units on Hand</span>
                <span className="text-base font-bold text-slate-900 mt-1">{stockSubMetrics.totalQuantity}</span>
              </div>
              <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-100 flex flex-col justify-between shadow-2xs">
                <span className="text-[11px] font-semibold text-amber-900 uppercase tracking-wider">Low Stock Alerts</span>
                <span className="text-base font-bold text-amber-700 mt-1">{stockSubMetrics.lowStockCount} Items</span>
              </div>
              <div className="p-3 bg-rose-50/70 rounded-xl border border-rose-100 flex flex-col justify-between shadow-2xs">
                <span className="text-[11px] font-semibold text-rose-900 uppercase tracking-wider">Out of Stock</span>
                <span className="text-base font-bold text-rose-700 mt-1">{stockSubMetrics.outOfStockCount} Items</span>
              </div>
            </div>

            {/* Stock View Mode Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-200 no-print">
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100/80 rounded-xl border border-slate-200/80">
                <button
                  type="button"
                  onClick={() => setStockViewMode('ALL')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    stockViewMode === 'ALL'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Boxes className="w-3.5 h-3.5" />
                  <span>All Stock</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStockViewMode('LOW_STOCK')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    stockViewMode === 'LOW_STOCK'
                      ? 'bg-white text-amber-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  <span>Low Stock ({stockSubMetrics.lowStockCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStockViewMode('OUT_OF_STOCK')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    stockViewMode === 'OUT_OF_STOCK'
                      ? 'bg-white text-rose-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <XCircle className="w-3.5 h-3.5 text-rose-600" />
                  <span>Out of Stock ({stockSubMetrics.outOfStockCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStockViewMode('CATEGORY')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    stockViewMode === 'CATEGORY'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Category Breakdown</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStockViewMode('BRAND')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    stockViewMode === 'BRAND'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>Brand Breakdown</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStockViewMode('MOVEMENTS')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    stockViewMode === 'MOVEMENTS'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Movement Audit Ledger</span>
                </button>
              </div>

              <div className="text-xs text-slate-500 font-medium">
                {stockViewMode === 'ALL' && `Showing ${stockData.length} inventory items`}
                {stockViewMode === 'LOW_STOCK' && `Showing ${filteredStockData.length} items needing reorder`}
                {stockViewMode === 'OUT_OF_STOCK' && `Showing ${filteredStockData.length} out of stock items`}
                {stockViewMode === 'CATEGORY' && `Aggregated by ${categoryStockData.length} categories`}
                {stockViewMode === 'BRAND' && `Aggregated by ${brandStockData.length} brands`}
                {stockViewMode === 'MOVEMENTS' && `Showing ${movementData.length} stock ledger entries`}
              </div>
            </div>

            {/* Active Stock Table View */}
            {stockViewMode === 'MOVEMENTS' ? (
              movementData.length === 0 && !isLoading ? (
                <EmptyState
                  title="No Stock Movements Recorded"
                  description="No inventory movement transactions found for the specified filters."
                  actionLabel="Reset Filters"
                  onAction={handleReset}
                />
              ) : (
                <Table
                  columns={stockMovementColumns}
                  data={movementData}
                  keyExtractor={(m) => m.id}
                  isLoading={isLoading}
                />
              )
            ) : stockViewMode === 'CATEGORY' ? (
              categoryStockData.length === 0 && !isLoading ? (
                <EmptyState
                  title="No Category Valuation Data"
                  description="No categories found with stock."
                  actionLabel="Reset Filters"
                  onAction={handleReset}
                />
              ) : (
                <Table
                  columns={categoryStockColumns}
                  data={categoryStockData}
                  keyExtractor={(c) => c.categoryName}
                  isLoading={isLoading}
                />
              )
            ) : stockViewMode === 'BRAND' ? (
              brandStockData.length === 0 && !isLoading ? (
                <EmptyState
                  title="No Brand Valuation Data"
                  description="No brands found with stock."
                  actionLabel="Reset Filters"
                  onAction={handleReset}
                />
              ) : (
                <Table
                  columns={brandStockColumns}
                  data={brandStockData}
                  keyExtractor={(b) => b.brandName}
                  isLoading={isLoading}
                />
              )
            ) : filteredStockData.length === 0 && !isLoading ? (
              <EmptyState
                title="No Stock Records Found"
                description={
                  stockViewMode === 'LOW_STOCK'
                    ? "Great news! No products are currently below their minimum stock threshold."
                    : stockViewMode === 'OUT_OF_STOCK'
                    ? "All products currently have stock on hand."
                    : "No inventory records matched your filters. Check product or category parameters."
                }
                actionLabel="Reset Filters"
                onAction={handleReset}
              />
            ) : (
              <Table
                columns={stockColumns}
                data={filteredStockData}
                keyExtractor={(i) => i.productId}
                isLoading={isLoading}
              />
            )}
          </div>
        )}

        {/* Product Table */}
        {activeCategory === 'PRODUCT' && (
          productData.length === 0 && !isLoading ? (
            <EmptyState
              title="No Products Found"
              description="No products matching your search criteria."
              actionLabel="Reset Filters"
              onAction={handleReset}
            />
          ) : (
            <Table
              columns={productColumns}
              data={productData}
              keyExtractor={(p) => p.id}
              isLoading={isLoading}
            />
          )
        )}

        {/* Customer Table */}
        {activeCategory === 'CUSTOMER' && (
          customerData.length === 0 && !isLoading ? (
            <EmptyState
              title="No Customer Records Found"
              description="All customers currently have settled accounts or no records matching filters."
              actionLabel="Reset Filters"
              onAction={handleReset}
            />
          ) : (
            <Table
              columns={customerColumns}
              data={customerData}
              keyExtractor={(c) => c.customerId}
              isLoading={isLoading}
            />
          )
        )}

        {/* Supplier Table */}
        {activeCategory === 'SUPPLIER' && (
          supplierData.length === 0 && !isLoading ? (
            <EmptyState
              title="No Supplier Records Found"
              description="No outstanding payables found for suppliers with current filters."
              actionLabel="Reset Filters"
              onAction={handleReset}
            />
          ) : (
            <Table
              columns={supplierColumns}
              data={supplierData}
              keyExtractor={(s) => s.supplierId}
              isLoading={isLoading}
            />
          )
        )}

        {/* Payment Table */}
        {activeCategory === 'PAYMENT' && (
          paymentData.length === 0 && !isLoading ? (
            <EmptyState
              title="No Payment Records Found"
              description="No payment transactions found for the specified period."
              actionLabel="Reset Filters"
              onAction={handleReset}
            />
          ) : (
            <Table
              columns={paymentColumns}
              data={paymentData}
              keyExtractor={(p) => p.id}
              isLoading={isLoading}
            />
          )
        )}

        {/* Expense Table */}
        {activeCategory === 'EXPENSE' && (
          expenseData.length === 0 && !isLoading ? (
            <EmptyState
              title="No Expense Records Found"
              description="No operating expenses recorded for the chosen criteria."
              actionLabel="Reset Filters"
              onAction={handleReset}
            />
          ) : (
            <Table
              columns={expenseColumns}
              data={expenseData}
              keyExtractor={(e) => e.id}
              isLoading={isLoading}
            />
          )
        )}

        {/* Profit Table */}
        {activeCategory === 'PROFIT' && (
          !profitData || profitData.items.length === 0 && !isLoading ? (
            <EmptyState
              title="No Profit History Available"
              description="No financial transactions recorded within the chosen timeline."
              actionLabel="Reset Filters"
              onAction={handleReset}
            />
          ) : (
            <Table
              columns={profitColumns}
              data={profitData ? profitData.items : []}
              keyExtractor={(i) => i.date}
              isLoading={isLoading}
            />
          )
        )}

        {/* Invoice Table */}
        {activeCategory === 'INVOICE' && (
          invoiceData.length === 0 && !isLoading ? (
            <EmptyState
              title="No Invoices Found"
              description="No customer sales invoices matched your search parameters."
              actionLabel="Reset Filters"
              onAction={handleReset}
            />
          ) : (
            <Table
              columns={invoiceColumns}
              data={invoiceData}
              keyExtractor={(inv) => inv.id}
              isLoading={isLoading}
            />
          )
        )}

        {/* Pagination Bar */}
        {activeCategory !== 'PROFIT' &&
          (activeCategory === 'SALES' ? salesViewMode === 'ITEMIZED' : true) &&
          (activeCategory === 'PURCHASE' ? purchaseViewMode === 'ITEMIZED' : true) &&
          (activeCategory === 'STOCK' ? ['ALL', 'MOVEMENTS'].includes(stockViewMode) : true) &&
          totalElements > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3 shadow-xs no-print">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalElements={totalElements}
              pageSize={pageSize}
              onPageChange={(p) => setCurrentPage(p)}
              onPageSizeChange={(s) => {
                setPageSize(s);
                setCurrentPage(0);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportsPage;
