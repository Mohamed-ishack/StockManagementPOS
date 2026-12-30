import React, { useEffect, useState, useCallback } from 'react';
import {
  Boxes,
  AlertTriangle,
  TrendingUp,
  DollarSign,
  PackageCheck,
  History,
  SlidersHorizontal,
  RefreshCw,
  Layers,
} from 'lucide-react';
import stockService from '../../services/stockService';
import type { StockValuationSummary } from '../../types';
import StockList from './StockList';
import StockMovementList from './StockMovementList';
import StockAdjustment from './StockAdjustment';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { formatCurrency } from '../../utils';

export const StockDashboard: React.FC = () => {
  const [valuation, setValuation] = useState<StockValuationSummary | null>(null);
  const [isLoadingValuation, setIsLoadingValuation] = useState<boolean>(true);

  // Active Tab: 'inventory' | 'movements'
  const [activeTab, setActiveTab] = useState<'inventory' | 'movements'>('inventory');

  // Filtered Product for History Tab
  const [historyProductId, setHistoryProductId] = useState<number | null>(null);
  const [historyProductName, setHistoryProductName] = useState<string | null>(null);

  // Standalone adjustment modal
  const [isAdjustmentModalOpen, setIsAdjustmentModalOpen] = useState<boolean>(false);

  const fetchValuation = useCallback(async () => {
    setIsLoadingValuation(true);
    try {
      const data = await stockService.getStockValuation();
      setValuation(data);
    } catch (err) {
      console.error('Failed to load stock valuation summary', err);
    } finally {
      setIsLoadingValuation(false);
    }
  }, []);

  useEffect(() => {
    fetchValuation();
  }, [fetchValuation]);

  const handleSelectProductHistory = (productId: number, productName: string) => {
    setHistoryProductId(productId);
    setHistoryProductName(productName);
    setActiveTab('movements');
  };

  const handleClearProductFilter = () => {
    setHistoryProductId(null);
    setHistoryProductName(null);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Boxes className="w-6 h-6 text-indigo-600" />
            Stock & Inventory Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time warehouse inventory levels, asset valuations, and audit movement tracking.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchValuation}
            disabled={isLoadingValuation}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-xs"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingValuation ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setIsAdjustmentModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm hover:shadow transition"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Stock Adjustment
          </button>
        </div>
      </div>

      {/* KPI Cards: Stock Valuation & Threshold Metrics */}
      {isLoadingValuation && !valuation ? (
        <div className="py-6">
          <LoadingSpinner message="Calculating real-time warehouse valuation..." />
        </div>
      ) : valuation ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Card 1: Total Valuation at Cost */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Asset Value (Cost)</span>
              <DollarSign className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="text-xl font-extrabold text-slate-900">
              {formatCurrency(valuation.totalValuationAtCost)}
            </div>
            <div className="text-[11px] text-slate-400">
              Units on hand: <strong className="text-slate-700">{valuation.totalQuantityOnHand}</strong>
            </div>
          </div>

          {/* Card 2: Retail Value & Potential Profit */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Retail Valuation</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-xl font-extrabold text-slate-900">
              {formatCurrency(valuation.totalValuationAtRetail)}
            </div>
            <div className="text-[11px] text-emerald-600 font-semibold">
              Potential profit: {formatCurrency(valuation.potentialProfit)}
            </div>
          </div>

          {/* Card 3: Stock Status Health */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Optimal In-Stock</span>
              <PackageCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-xl font-extrabold text-slate-900">
              {valuation.inStockProducts}{' '}
              <span className="text-xs font-normal text-slate-400">/ {valuation.totalProducts} items</span>
            </div>
            <div className="text-[11px] text-slate-400">Healthy warehouse levels</div>
          </div>

          {/* Card 4: Inventory Alerts */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Inventory Alerts</span>
              <AlertTriangle className="w-4 h-4 text-amber-500" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-extrabold text-amber-600">
                {valuation.lowStockProducts}
              </span>
              <span className="text-xs font-semibold text-slate-400">low</span>
              <span className="text-slate-300">•</span>
              <span className="text-xl font-extrabold text-rose-600">
                {valuation.outOfStockProducts}
              </span>
              <span className="text-xs font-semibold text-slate-400">out</span>
            </div>
            <div className="text-[11px] text-slate-400">Restock attention needed</div>
          </div>
        </div>
      ) : null}

      {/* Tabs Navigation */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-px">
        <button
          type="button"
          onClick={() => setActiveTab('inventory')}
          className={`flex items-center gap-2 px-5 py-2.5 text-sm font-bold border-b-2 transition ${
            activeTab === 'inventory'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Warehouse Stock Inventory</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('movements')}
          className={`flex items-center gap-2 px-5 py-2.5 text-sm font-bold border-b-2 transition ${
            activeTab === 'movements'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Movement Audit Ledger</span>
          {historyProductName && (
            <span className="w-2 h-2 rounded-full bg-indigo-600" />
          )}
        </button>
      </div>

      {/* Tab Panels */}
      {activeTab === 'inventory' ? (
        <StockList onSelectProductHistory={handleSelectProductHistory} />
      ) : (
        <StockMovementList
          initialProductId={historyProductId}
          initialProductName={historyProductName}
          onClearProductFilter={handleClearProductFilter}
        />
      )}

      {/* Standalone Stock Adjustment Modal */}
      <StockAdjustment
        isOpen={isAdjustmentModalOpen}
        onClose={() => setIsAdjustmentModalOpen(false)}
        onSuccess={() => {
          fetchValuation();
        }}
      />
    </div>
  );
};

export default StockDashboard;
