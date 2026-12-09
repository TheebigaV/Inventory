'use client';

import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import {
  HiOutlineChartBar,
  HiOutlineCube,
  HiOutlineTag,
  HiOutlineTruck,
  HiOutlineExclamationCircle,
  HiOutlineDownload,
  HiOutlineTrendingUp,
  HiOutlineRefresh,
  HiOutlineArchive,
  HiOutlineSparkles,
} from 'react-icons/hi';
import toast from 'react-hot-toast';

interface SummaryData {
  period: string;
  total_items: number;
  total_categories: number;
  total_suppliers: number;
  total_stock_units: number;
  period_outbound_units: number;
  period_inbound_units: number;
  inventory_turnover: number;
  low_stock_count: number;
  dead_stock_count: number;
  overstock_count: number;
  active_borrowings: number;
  low_stock_items: Array<{ id: number; name: string; quantity: number }>;
  dead_stock_items: Array<{ id: number; name: string; quantity: number; code?: string }>;
  overstock_items: Array<{ id: number; name: string; quantity: number; code?: string }>;
  best_selling_products: Array<{
    item_id: number;
    name: string;
    code: string;
    category: string;
    current_quantity: number;
    total_sold: number;
  }>;
  sales_trend: Array<{ date: string; units: number }>;
  frequently_bought_together: Array<{
    item_a: string;
    item_b: string;
    co_occurrences: number;
  }>;
  recent_transactions: Array<{
    id: number;
    type: string;
    quantity: number;
    created_at: string;
    item?: { name: string };
    reason?: string;
  }>;
}

export default function ReportsPage() {
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [period, setPeriod] = useState<string>('weekly');
  const [loading, setLoading] = useState(true);

  const fetchSummary = useCallback(async (selectedPeriod: string) => {
    setLoading(true);
    try {
      const res = await api.get(`/reports/summary?period=${selectedPeriod}`);
      setSummary(res.data);
    } catch {
      toast.error('Failed to load report summary');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary(period);
  }, [period, fetchSummary]);

  const handleExportCSV = () => {
    if (!summary || !summary.recent_transactions) return;

    let csvContent = 'data:text/csv;charset=utf-8,ID,Timestamp,Item,Type,Quantity,Reason\n';
    summary.recent_transactions.forEach((t) => {
      csvContent += `${t.id},"${t.created_at}","${t.item?.name || 'N/A'}",${t.type},${t.quantity},"${t.reason || ''}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Inventory_Report_${period}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Report exported to CSV successfully');
  };

  if (loading && !summary) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-4 border-violet-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const maxTrendUnits = Math.max(1, ...(summary?.sales_trend?.map((d) => Number(d.units)) || [1]));

  return (
    <div className="space-y-6">
      {/* Header & Period Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <HiOutlineChartBar className="w-7 h-7 text-violet-600" />
            Sales &amp; Inventory Analytics
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Period-based sales trends, turnover, dead-stock, overstock, and purchasing behaviour
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="px-3 py-2 text-sm font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200"
          >
            <option value="daily">Daily (Last 24h)</option>
            <option value="weekly">Weekly (Last 7 Days)</option>
            <option value="quarterly">Quarterly (Last 3 Months)</option>
            <option value="yearly">Yearly (Last 12 Months)</option>
          </select>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-violet-600 dark:hover:bg-violet-700 text-white text-sm font-medium rounded-xl transition-all"
          >
            <HiOutlineDownload className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">Period Outbound</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                {summary?.period_outbound_units ?? 0} units
              </p>
            </div>
            <div className="p-3 bg-violet-50 dark:bg-violet-500/10 rounded-xl text-violet-600">
              <HiOutlineTrendingUp className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">Inventory Turnover</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                {summary?.inventory_turnover ?? 0}x
              </p>
            </div>
            <div className="p-3 bg-emerald-50 dark:bg-emerald-500/10 rounded-xl text-emerald-600">
              <HiOutlineRefresh className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">Low Stock Alerts</p>
              <p className="text-2xl font-bold text-red-600 mt-1">{summary?.low_stock_count ?? 0}</p>
            </div>
            <div className="p-3 bg-red-50 dark:bg-red-500/10 rounded-xl text-red-600">
              <HiOutlineExclamationCircle className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">Dead / Overstock</p>
              <p className="text-2xl font-bold text-amber-600 mt-1">
                {summary?.dead_stock_count ?? 0} / {summary?.overstock_count ?? 0}
              </p>
            </div>
            <div className="p-3 bg-amber-50 dark:bg-amber-500/10 rounded-xl text-amber-600">
              <HiOutlineArchive className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      {/* Sales Trend & Best Selling Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <h3 className="font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <HiOutlineChartBar className="w-5 h-5 text-violet-600" />
            Sales / Outbound Trend ({period})
          </h3>
          {summary?.sales_trend && summary.sales_trend.length > 0 ? (
            <div className="flex items-end gap-2 h-44 pt-4">
              {summary.sales_trend.map((d) => {
                const barHeightPx = Math.max(10, Math.round((Number(d.units) / maxTrendUnits) * 120));
                return (
                  <div key={d.date} className="flex-1 h-full flex flex-col justify-end items-center gap-1 group">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {d.units}
                    </span>
                    <div
                      className="w-full max-w-[48px] bg-violet-500 hover:bg-violet-600 rounded-t-md transition-all duration-300"
                      style={{ height: `${barHeightPx}px` }}
                      title={`${d.date}: ${d.units} units`}
                    />
                    <span className="text-[10px] text-slate-500 truncate max-w-full">
                      {d.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-10 text-center">
              No outbound transactions recorded for this period yet.
            </p>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <h3 className="font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <HiOutlineCube className="w-5 h-5 text-emerald-600" />
            Best-Selling Products ({period})
          </h3>
          {summary?.best_selling_products && summary.best_selling_products.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {summary.best_selling_products.map((p) => (
                <div key={p.item_id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.category} • In stock: {p.current_quantity}</p>
                  </div>
                  <span className="px-2.5 py-1 text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 rounded-full">
                    {p.total_sold} sold
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-10 text-center">No sales data for this period.</p>
          )}
        </div>
      </div>

      {/* Dead Stock, Overstock & Frequently Bought Together */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <h3 className="font-semibold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
            <HiOutlineArchive className="w-5 h-5 text-amber-500" />
            Dead-Stock Items (30d)
          </h3>
          {summary?.dead_stock_items && summary.dead_stock_items.length > 0 ? (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {summary.dead_stock_items.map((item) => (
                <div key={item.id} className="flex justify-between text-sm py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-700 dark:text-slate-300">{item.name}</span>
                  <span className="font-semibold text-amber-600">{item.quantity} idle</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No dead-stock items detected.</p>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <h3 className="font-semibold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
            <HiOutlineTruck className="w-5 h-5 text-blue-500" />
            Overstock Alerts
          </h3>
          {summary?.overstock_items && summary.overstock_items.length > 0 ? (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {summary.overstock_items.map((item) => (
                <div key={item.id} className="flex justify-between text-sm py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-700 dark:text-slate-300">{item.name}</span>
                  <span className="font-semibold text-blue-600">{item.quantity} units</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No overstocked items detected.</p>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <h3 className="font-semibold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
            <HiOutlineSparkles className="w-5 h-5 text-violet-500" />
            Frequently Bought Together
          </h3>
          {summary?.frequently_bought_together && summary.frequently_bought_together.length > 0 ? (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {summary.frequently_bought_together.map((pair, idx) => (
                <div key={idx} className="flex justify-between items-center text-sm py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-700 dark:text-slate-300">
                    {pair.item_a} + {pair.item_b}
                  </span>
                  <span className="text-xs font-semibold px-2 py-0.5 bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300 rounded-full">
                    {pair.co_occurrences}x
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">Not enough co-occurrence data yet.</p>
          )}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-semibold text-slate-900 dark:text-white flex items-center gap-2">
          <HiOutlineTag className="w-5 h-5 text-violet-600" />
          Recent Stock Movements
        </div>
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {summary?.recent_transactions && summary.recent_transactions.length > 0 ? (
            summary.recent_transactions.map((t) => (
              <div key={t.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">{t.item?.name || 'Item'}</p>
                  <p className="text-xs text-slate-500">{t.reason || 'Stock movement'}</p>
                </div>
                <span className={`font-semibold text-sm ${t.type === 'in' ? 'text-emerald-600' : 'text-red-600'}`}>
                  {t.type === 'in' ? '+' : '-'}{t.quantity}
                </span>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-sm text-slate-500">No recent movements recorded.</div>
          )}
        </div>
      </div>
    </div>
  );
}
