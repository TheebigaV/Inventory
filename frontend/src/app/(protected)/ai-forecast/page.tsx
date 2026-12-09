'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import {
  HiOutlineSparkles,
  HiOutlineTrendingUp,
  HiOutlineExclamation,
  HiOutlineCheckCircle,
  HiOutlineRefresh,
  HiOutlineChartBar,
  HiOutlineCube,
  HiOutlineTag,
  HiOutlineCurrencyDollar,
  HiOutlineShieldCheck
} from 'react-icons/hi';

interface Item {
  id: number;
  name: string;
  code: string;
  quantity: number;
  category?: { id: number; name: string };
  place?: { name: string; cupboard?: { name: string } };
}

interface PredictionResult {
  status: string;
  model_name: string;
  predicted_units_sold: number;
  current_inventory: number;
  recommended_reorder_quantity: number;
  stockout_risk: string;
  dynamic_metrics?: ModelMetric[];
  note?: string;
  inputs_processed?: {
    category: string;
    price: number;
    discount: number;
    inventory_level: number;
    seasonality: string;
    weather_condition: string;
    holiday_promotion: string;
  };
}

interface ModelMetric {
  model: string;
  mae: number;
  rmse: number;
  mape: number;
  status: string;
}

interface ItemForecast {
  item_id: number;
  item_name: string;
  item_code: string;
  category: string;
  current_quantity: number;
  forecast_daily_demand: number;
  predicted_30d_demand: number;
  trend_percentage: number;
  seasonal_multiplier: number;
  days_until_stockout: number | null;
  recommended_reorder_quantity: number;
  reorder_timing: string;
  stock_status: string;
  confidence_score?: number;
  confidence_label?: string;
  explanation: string;
}

interface ForecastSummary {
  total_items: number;
  stockout_imminent: number;
  low_stock: number;
  overstocked: number;
  dead_stock: number;
  optimal: number;
}

export default function AIForecastPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string>('');
  
  // Prediction Form State
  const [category, setCategory] = useState<string>('');
  const [region, setRegion] = useState<string>('');
  const [inventoryLevel, setInventoryLevel] = useState<number | ''>('');
  const [price, setPrice] = useState<number | ''>('');
  const [discount, setDiscount] = useState<number | ''>('');
  const [seasonality, setSeasonality] = useState<string>('');
  const [weatherCondition, setWeatherCondition] = useState<string>('');
  const [holidayPromotion, setHolidayPromotion] = useState<string>('');

  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [metrics, setMetrics] = useState<ModelMetric[]>([]);
  const [seasonMode, setSeasonMode] = useState<string>('normal');
  const [allForecasts, setAllForecasts] = useState<ItemForecast[]>([]);
  const [forecastSummary, setForecastSummary] = useState<ForecastSummary | null>(null);
  const [forecastLoading, setForecastLoading] = useState<boolean>(false);
  const [reorderingId, setReorderingId] = useState<number | null>(null);
  const [forecastFilter, setForecastFilter] = useState<string>('ALL');
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const formatStatusLabel = (status: string) => {
    switch (status) {
      case 'STOCKOUT_IMMINENT':
        return 'Stockout Soon';
      case 'LOW_STOCK':
        return 'Low Stock';
      case 'OVERSTOCKED':
        return 'Overstocked';
      case 'DEAD_STOCK':
        return 'Dead Stock';
      case 'OPTIMAL':
        return 'Optimal';
      default:
        return status.replace(/_/g, ' ');
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'STOCKOUT_IMMINENT':
        return 'badge damaged';
      case 'LOW_STOCK':
        return 'badge borrowed';
      case 'OVERSTOCKED':
        return 'badge admin';
      case 'DEAD_STOCK':
        return 'badge missing';
      default:
        return 'badge in-store';
    }
  };

  const filteredForecasts = allForecasts.filter((f) => {
    if (forecastFilter === 'ALL') return true;
    if (forecastFilter === 'ACTION') return f.recommended_reorder_quantity > 0;
    return f.stock_status === forecastFilter;
  });

  const handleApplyReorder = async (itemId: number, qty: number, itemName: string) => {
    setReorderingId(itemId);
    try {
      await api.post('/stock-transactions', {
        item_id: itemId,
        type: 'in',
        quantity: qty,
        reason: `AI Reorder Recommendation for ${itemName}`,
      });
      await Promise.all([fetchAllForecasts(seasonMode), fetchItems()]);
    } catch (e) {
      console.error('Failed to apply AI reorder:', e);
    } finally {
      setReorderingId(null);
    }
  };

  const applyPreset = (preset: 'christmas' | 'normal' | 'high_price') => {
    if (preset === 'christmas') {
      setCategory('Electronics');
      setRegion('North');
      setInventoryLevel(20);
      setPrice(49.99);
      setDiscount(20);
      setSeasonality('Winter');
      setWeatherCondition('Snowy');
      setHolidayPromotion('Christmas');
    } else if (preset === 'normal') {
      setCategory('Supplies');
      setRegion('East');
      setInventoryLevel(50);
      setPrice(25.0);
      setDiscount(0);
      setSeasonality('Spring');
      setWeatherCondition('Sunny');
      setHolidayPromotion('None');
    } else {
      setCategory('Electronics');
      setRegion('West');
      setInventoryLevel(35);
      setPrice(149.99);
      setDiscount(0);
      setSeasonality('Summer');
      setWeatherCondition('Sunny');
      setHolidayPromotion('None');
    }
  };

  useEffect(() => {
    fetchItems();
    fetchMetrics();
    fetchAllForecasts('normal');
  }, []);

  const fetchAllForecasts = async (season: string) => {
    setForecastLoading(true);
    try {
      const res = await api.get(`/ai/forecast-all?season=${season}`);
      setAllForecasts(res.data?.forecasts || []);
      setForecastSummary(res.data?.summary || null);
    } catch (e) {
      console.error('Failed to fetch all forecasts:', e);
    } finally {
      setForecastLoading(false);
    }
  };

  const fetchItems = async () => {
    try {
      const res = await api.get('/items');
      setItems(res.data);
    } catch (e) {
      console.error('Failed to fetch items:', e);
    }
  };

  const fetchMetrics = async () => {
    try {
      const res = await api.get('/ai/metrics');
      if (res.data?.metrics_table) {
        setMetrics(res.data.metrics_table);
      }
    } catch (e) {
      console.error('Failed to fetch AI metrics:', e);
    }
  };

  const handleSelectItem = (id: string) => {
    setSelectedItemId(id);
    const item = items.find((i) => i.id.toString() === id);
    if (item) {
      setInventoryLevel(item.quantity);
      if (item.category?.name) {
        setCategory(item.category.name);
      }
    }
  };

  const handlePredict = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);

    try {
      const numPrice = Number(price) || 0;
      const numDiscount = Number(discount) || 0;
      const numInventory = Number(inventoryLevel) || 0;

      const res = await api.post('/ai/predict', {
        category,
        region,
        inventory_level: numInventory,
        price: numPrice,
        discount: numDiscount,
        seasonality,
        weather_condition: weatherCondition,
        holiday_promotion: holidayPromotion,
        units_ordered: 15,
        competitor_pricing: numPrice * 1.05,
      });

      setResult(res.data);

      if (res.data?.dynamic_metrics) {
        setMetrics(res.data.dynamic_metrics);
      }
    } catch (err) {
      console.error('Prediction API Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const getRiskBadge = (risk: string) => {
    switch (risk) {
      case 'CRITICAL_STOCKOUT_RISK':
        return <span className="badge damaged"><HiOutlineExclamation /> Critical Stockout Warning</span>;
      case 'HIGH_RISK':
        return <span className="badge borrowed"><HiOutlineExclamation /> High Stockout Risk</span>;
      case 'OVERSTOCKED':
        return <span className="badge staff">Overstocked</span>;
      default:
        return <span className="badge in-store"><HiOutlineCheckCircle /> Optimal Stock Level</span>;
    }
  };

  return (
    <div>
      <div className="page-header flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <HiOutlineSparkles /> Machine Learning Intelligence
          </div>
          <h2>AI Demand Forecast & Analytics</h2>
          <p>Powered by <span className="text-emerald-400 font-semibold">{result?.model_name || 'Linear Regression'} Demand Model</span></p>
        </div>
      </div>

      {/* AI Executive Summary Banner */}
      {forecastSummary && (
        <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-emerald-500/15 via-cyan-500/10 to-violet-500/15 border border-emerald-500/30 flex items-start gap-3">
          <HiOutlineSparkles className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold text-[var(--text-primary)]">AI Executive Insight</p>
            <p className="text-[var(--text-secondary)] mt-0.5">
              {forecastSummary.stockout_imminent + forecastSummary.low_stock} item(s) need restocking soon
              {seasonMode !== 'normal' ? ` (${seasonMode} seasonal boost active)` : ''}.{' '}
              {forecastSummary.dead_stock > 0
                ? `${forecastSummary.dead_stock} dead-stock item(s) detected—consider clearance promotions. `
                : ''}
              {forecastSummary.overstocked > 0
                ? `${forecastSummary.overstocked} item(s) are currently overstocked.`
                : ''}
            </p>
          </div>
        </div>
      )}

      {/* Proactive AI Inventory Intelligence (Historical + Seasonal) */}
      <div className="glass-card p-6 mb-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 mb-4 border-b border-[var(--border-color)]">
          <div>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <HiOutlineTrendingUp className="text-emerald-500" />
              Proactive Stockout &amp; Reorder Intelligence
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Real-time demand velocity, days-to-stockout, festive/seasonal multipliers, and AI explanations
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-[var(--text-secondary)]">Season / Festive Mode:</label>
            <select
              value={seasonMode}
              onChange={(e) => {
                setSeasonMode(e.target.value);
                fetchAllForecasts(e.target.value);
              }}
              className="form-select !w-auto !py-1.5 !px-3 text-sm"
            >
              <option value="normal">Normal (1.0x)</option>
              <option value="christmas">Christmas Peak (1.45x)</option>
              <option value="festive">Festive Season (1.40x)</option>
              <option value="new_year">New Year (1.35x)</option>
              <option value="winter">Winter (1.20x)</option>
              <option value="summer">Summer (1.15x)</option>
            </select>
          </div>
        </div>

        {forecastSummary && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-5">
            <button
              type="button"
              onClick={() => setForecastFilter(forecastFilter === 'STOCKOUT_IMMINENT' ? 'ALL' : 'STOCKOUT_IMMINENT')}
              className={`p-3 rounded-xl bg-red-500/10 border text-center transition hover:scale-[1.02] ${
                forecastFilter === 'STOCKOUT_IMMINENT' ? 'border-red-500 ring-2 ring-red-500/20' : 'border-red-500/20'
              }`}
            >
              <p className="text-xs font-medium text-red-600 dark:text-red-400">Stockout Imminent</p>
              <p className="text-xl font-bold text-red-600 dark:text-red-400">{forecastSummary.stockout_imminent}</p>
            </button>
            <button
              type="button"
              onClick={() => setForecastFilter(forecastFilter === 'LOW_STOCK' ? 'ALL' : 'LOW_STOCK')}
              className={`p-3 rounded-xl bg-amber-500/10 border text-center transition hover:scale-[1.02] ${
                forecastFilter === 'LOW_STOCK' ? 'border-amber-500 ring-2 ring-amber-500/20' : 'border-amber-500/20'
              }`}
            >
              <p className="text-xs font-medium text-amber-600 dark:text-amber-400">Low Stock</p>
              <p className="text-xl font-bold text-amber-600 dark:text-amber-400">{forecastSummary.low_stock}</p>
            </button>
            <button
              type="button"
              onClick={() => setForecastFilter(forecastFilter === 'OVERSTOCKED' ? 'ALL' : 'OVERSTOCKED')}
              className={`p-3 rounded-xl bg-blue-500/10 border text-center transition hover:scale-[1.02] ${
                forecastFilter === 'OVERSTOCKED' ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-blue-500/20'
              }`}
            >
              <p className="text-xs font-medium text-blue-600 dark:text-blue-400">Overstocked</p>
              <p className="text-xl font-bold text-blue-600 dark:text-blue-400">{forecastSummary.overstocked}</p>
            </button>
            <button
              type="button"
              onClick={() => setForecastFilter(forecastFilter === 'DEAD_STOCK' ? 'ALL' : 'DEAD_STOCK')}
              className={`p-3 rounded-xl bg-slate-500/10 border text-center transition hover:scale-[1.02] ${
                forecastFilter === 'DEAD_STOCK' ? 'border-slate-500 ring-2 ring-slate-500/20' : 'border-slate-500/20'
              }`}
            >
              <p className="text-xs font-medium text-[var(--text-secondary)]">Dead Stock</p>
              <p className="text-xl font-bold text-[var(--text-primary)]">{forecastSummary.dead_stock}</p>
            </button>
            <button
              type="button"
              onClick={() => setForecastFilter(forecastFilter === 'OPTIMAL' ? 'ALL' : 'OPTIMAL')}
              className={`p-3 rounded-xl bg-emerald-500/10 border text-center transition hover:scale-[1.02] ${
                forecastFilter === 'OPTIMAL' ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-emerald-500/20'
              }`}
            >
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Optimal</p>
              <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{forecastSummary.optimal}</p>
            </button>
          </div>
        )}

        {/* Quick Filter Bar */}
        {allForecasts.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'ALL', label: `All (${allForecasts.length})` },
                { key: 'ACTION', label: `Needs Reorder (${allForecasts.filter((f) => f.recommended_reorder_quantity > 0).length})` },
                { key: 'LOW_STOCK', label: 'Low Stock' },
                { key: 'OVERSTOCKED', label: 'Overstocked' },
                { key: 'DEAD_STOCK', label: 'Dead Stock' },
                { key: 'OPTIMAL', label: 'Optimal' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setForecastFilter(tab.key)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                    forecastFilter === tab.key
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800/70 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {forecastLoading ? (
          <p className="text-sm text-[var(--text-secondary)] py-6 text-center">Analyzing historical inventory trends...</p>
        ) : filteredForecasts.length > 0 ? (
          <div className="table-container border border-[var(--border-color)] rounded-xl overflow-hidden">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Item &amp; Status</th>
                  <th>Stock &amp; Velocity</th>
                  <th>Days Left</th>
                  <th>Confidence</th>
                  <th>AI Insight</th>
                  <th className="text-right">Recommended Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredForecasts.slice(0, 12).map((f) => {
                  const conf = f.confidence_score ?? 75;
                  const isExpanded = expandedId === f.item_id;
                  const daysColor =
                    f.days_until_stockout === null
                      ? 'text-[var(--text-secondary)]'
                      : f.days_until_stockout <= 5
                      ? 'text-red-600 dark:text-red-400 font-bold'
                      : f.days_until_stockout <= 10
                      ? 'text-amber-600 dark:text-amber-400 font-semibold'
                      : 'text-emerald-600 dark:text-emerald-400 font-semibold';

                  return (
                    <tr key={f.item_id}>
                      <td>
                        <div className="font-semibold text-[var(--text-primary)] mb-1">{f.item_name}</div>
                        <span className={getStatusBadgeClass(f.stock_status)}>
                          {formatStatusLabel(f.stock_status)}
                        </span>
                      </td>
                      <td className="tabular-nums">
                        <div className="font-semibold text-[var(--text-primary)]">{f.current_quantity} in stock</div>
                        <div className="text-xs text-[var(--text-secondary)]">{f.forecast_daily_demand}/day demand</div>
                      </td>
                      <td className={`tabular-nums ${daysColor}`}>
                        {f.days_until_stockout !== null ? `${f.days_until_stockout}d` : '—'}
                      </td>
                      <td className="min-w-[110px]">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-semibold text-[var(--text-primary)]">{conf}%</span>
                          <span className="text-[var(--text-secondary)]">{f.confidence_label ?? 'Medium'}</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              conf >= 75 ? 'bg-emerald-500' : conf >= 55 ? 'bg-cyan-500' : 'bg-amber-500'
                            }`}
                            style={{ width: `${Math.min(100, conf)}%` }}
                          />
                        </div>
                      </td>
                      <td className="max-w-xs">
                        <p className={`text-xs text-[var(--text-secondary)] leading-relaxed ${isExpanded ? '' : 'line-clamp-2'}`}>
                          {f.explanation}
                        </p>
                        {f.explanation && f.explanation.length > 95 && (
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : f.item_id)}
                            className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline mt-0.5"
                          >
                            {isExpanded ? 'Show less' : 'Read more'}
                          </button>
                        )}
                      </td>
                      <td className="text-right">
                        {f.recommended_reorder_quantity > 0 ? (
                          <div className="inline-flex flex-col items-end gap-1.5">
                            <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                              +{f.recommended_reorder_quantity} units
                              <span className="text-[var(--text-secondary)] font-normal ml-1">({f.reorder_timing})</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleApplyReorder(f.item_id, f.recommended_reorder_quantity, f.item_name)}
                              disabled={reorderingId === f.item_id}
                              className="btn btn-primary btn-sm !py-1.5 !px-3 disabled:opacity-50"
                            >
                              {reorderingId === f.item_id ? 'Applying...' : 'Apply Reorder'}
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-[var(--text-secondary)]">{f.reorder_timing}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-[var(--text-secondary)] py-6 text-center">No items match this filter.</p>
        )}

        {/* Visual Comparison Chart: Current Stock vs Predicted 30-Day Demand */}
        {allForecasts.length > 0 && (
          <div className="mt-6 pt-5 border-t border-[var(--border-color)]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h4 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <HiOutlineChartBar className="text-cyan-500" />
                Current Stock vs. Predicted 30-Day Demand
              </h4>
              <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" /> Current Stock
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> 30d Predicted Demand
                </span>
              </div>
            </div>
            <div className="space-y-3">
              {allForecasts.slice(0, 6).map((f) => {
                const maxVal = Math.max(1, f.current_quantity, f.predicted_30d_demand);
                const stockPct = Math.round((f.current_quantity / maxVal) * 100);
                const demandPct = Math.round((f.predicted_30d_demand / maxVal) * 100);
                return (
                  <div key={f.item_id} className="text-xs">
                    <div className="flex justify-between mb-1">
                      <span className="font-medium text-[var(--text-primary)]">{f.item_name}</span>
                      <span className="text-[var(--text-secondary)]">
                        Stock: {f.current_quantity} | 30d Demand: {f.predicted_30d_demand}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="w-full bg-slate-200 dark:bg-slate-800/60 rounded-full h-2 overflow-hidden">
                        <div className="bg-cyan-500 h-2 rounded-full" style={{ width: `${stockPct}%` }} />
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-800/60 rounded-full h-2 overflow-hidden">
                        <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${demandPct}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Main Grid: Form Left, Prediction Cards Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        
        {/* Prediction Input Form */}
        <div className="lg:col-span-6 glass-card p-6">
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-[var(--border-color)]">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <HiOutlineChartBar className="text-emerald-500" /> Forecast Parameters
            </h3>
            {items.length > 0 && (
              <select
                value={selectedItemId}
                onChange={(e) => handleSelectItem(e.target.value)}
                className="form-select !w-auto !py-1.5 !px-3 text-xs"
              >
                <option value="">Auto-fill from Item...</option>
                {items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({i.quantity} in stock)
                  </option>
                ))}
              </select>
            )}
          </div>

          <form onSubmit={handlePredict} className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 pb-2">
              <span className="text-xs text-slate-400">Quick Presets:</span>
              <button type="button" onClick={() => applyPreset('christmas')} className="px-2.5 py-1 text-xs rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 border border-emerald-500/30">
                Christmas Sale (-20%)
              </button>
              <button type="button" onClick={() => applyPreset('normal')} className="px-2.5 py-1 text-xs rounded-lg bg-cyan-500/15 text-cyan-400 hover:bg-cyan-500/25 border border-cyan-500/30">
                Normal Day
              </button>
              <button type="button" onClick={() => applyPreset('high_price')} className="px-2.5 py-1 text-xs rounded-lg bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 border border-amber-500/30">
                High Price Test
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label text-xs">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="form-select"
                  required
                >
                  <option value="">Select Category...</option>
                  <option value="Electronics">Electronics</option>
                  <option value="Furniture">Furniture</option>
                  <option value="Supplies">Supplies</option>
                  <option value="Tools">Tools</option>
                  <option value="Apparel">Apparel</option>
                  {category && !['Electronics', 'Furniture', 'Supplies', 'Tools', 'Apparel'].includes(category) && (
                    <option value={category}>{category}</option>
                  )}
                  <option value="Medical">Medical</option>
                </select>
              </div>

              <div>
                <label className="form-label text-xs">Region</label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="form-select"
                  required
                >
                  <option value="">Select Region...</option>
                  <option value="North">North</option>
                  <option value="South">South</option>
                  <option value="East">East</option>
                  <option value="West">West</option>
                  <option value="Central">Central</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="form-label text-xs">Current Stock</label>
                <input
                  type="number"
                  min="0"
                  placeholder="e.g. 30"
                  value={inventoryLevel}
                  onChange={(e) => setInventoryLevel(e.target.value === '' ? '' : Number(e.target.value))}
                  className="form-input"
                  required
                />
              </div>

              <div>
                <label className="form-label text-xs">Price ($)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g. 49.99"
                  value={price}
                  onChange={(e) => setPrice(e.target.value === '' ? '' : Number(e.target.value))}
                  className="form-input"
                  required
                />
              </div>

              <div>
                <label className="form-label text-xs">Discount (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  placeholder="e.g. 10"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value === '' ? '' : Number(e.target.value))}
                  className="form-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="form-label text-xs">Seasonality</label>
                <select
                  value={seasonality}
                  onChange={(e) => setSeasonality(e.target.value)}
                  className="form-select"
                  required
                >
                  <option value="">Select...</option>
                  <option value="Summer">Summer</option>
                  <option value="Winter">Winter</option>
                  <option value="Spring">Spring</option>
                  <option value="Autumn">Autumn</option>
                </select>
              </div>

              <div>
                <label className="form-label text-xs">Weather</label>
                <select
                  value={weatherCondition}
                  onChange={(e) => setWeatherCondition(e.target.value)}
                  className="form-select"
                  required
                >
                  <option value="">Select...</option>
                  <option value="Sunny">Sunny</option>
                  <option value="Rainy">Rainy</option>
                  <option value="Cold">Cold</option>
                  <option value="Stormy">Stormy</option>
                </select>
              </div>

              <div>
                <label className="form-label text-xs">Promotion</label>
                <select
                  value={holidayPromotion}
                  onChange={(e) => setHolidayPromotion(e.target.value)}
                  className="form-select"
                  required
                >
                  <option value="">Select...</option>
                  <option value="None">None</option>
                  <option value="Black Friday">Black Friday</option>
                  <option value="Christmas">Christmas</option>
                  <option value="Back to School">Back to School</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full justify-center mt-2"
              style={{ padding: '12px' }}
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Computing Prediction...</span>
                </div>
              ) : (
                <>
                  <HiOutlineSparkles className="text-lg" /> Run AI Demand Forecast
                </>
              )}
            </button>
          </form>
        </div>

        {/* Prediction Results Cards */}
        <div className="lg:col-span-6 space-y-4">
          {result ? (
            <>
              {/* Primary Prediction Banner */}
              <div className="glass-card p-6 bg-gradient-to-br from-white via-emerald-50/40 to-emerald-100/40 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/40 border-emerald-500/30">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs uppercase tracking-wider font-semibold text-[var(--text-secondary)]">
                    Predicted Demand ({seasonality || 'Selected Season'})
                  </span>
                  {getRiskBadge(result.stockout_risk)}
                </div>

                <div className="flex items-baseline gap-3 mb-4">
                  <span className="text-5xl font-extrabold text-emerald-600 dark:text-emerald-400">
                    {result.predicted_units_sold}
                  </span>
                  <span className="text-[var(--text-secondary)] font-medium text-sm">Units Sold Expected</span>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-[var(--border-color)]">
                  <div>
                    <div className="text-xs text-[var(--text-secondary)] mb-1">Current Inventory</div>
                    <div className="text-2xl font-bold text-[var(--text-primary)]">{result.current_inventory} units</div>
                  </div>
                  <div>
                    <div className="text-xs text-[var(--text-secondary)] mb-1">Recommended Reorder</div>
                    <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                      +{result.recommended_reorder_quantity} units
                    </div>
                  </div>
                </div>
              </div>

              {/* Status Details */}
              <div className="glass-card p-5">
                <h4 className="text-sm font-semibold mb-3 flex items-center gap-2 text-[var(--text-primary)]">
                  <HiOutlineShieldCheck className="text-emerald-500" /> AI Inventory Recommendation
                </h4>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {result.recommended_reorder_quantity > 0 ? (
                    `Based on current trends, pricing ($${price}), and expected ${seasonality.toLowerCase()} demand, your inventory level of ${result.current_inventory} is lower than predicted demand (${result.predicted_units_sold}). We recommend placing an order for +${result.recommended_reorder_quantity} units to avoid stockout.`
                  ) : (
                    `Your current stock level of ${result.current_inventory} units is sufficient to meet the expected demand of ${result.predicted_units_sold} units. No immediate reordering is required.`
                  )}
                </p>
              </div>
            </>
          ) : (
            <div className="glass-card p-8 text-center flex flex-col items-center justify-center min-h-[340px]">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4 text-emerald-400 text-2xl">
                <HiOutlineSparkles />
              </div>
              <h4 className="text-base font-bold text-[var(--text-primary)] mb-1">Ready for Prediction</h4>
              <p className="text-xs text-[var(--text-secondary)] max-w-sm leading-relaxed">
                Fill out the parameters on the left or select an item to auto-fill, then click <strong className="text-emerald-500">Run AI Demand Forecast</strong> to generate real-time AI predictions.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Model Benchmark Performance Table */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-[var(--border-color)]">
          <div>
            <h3 className="text-base font-bold flex items-center gap-2">
              <HiOutlineTrendingUp className="text-emerald-500" /> AI Model Evaluation Benchmarks
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-1">Comparative evaluation metrics from thesis interim report</p>
          </div>
          <span className="badge in-store">
            Dataset: Retail SME Demand
          </span>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Model Architecture</th>
                <th>Mean Absolute Error (MAE)</th>
                <th>Root Mean Squared Error (RMSE)</th>
                <th>MAPE (%)</th>
                <th>Evaluation Status</th>
              </tr>
            </thead>
            <tbody>
              {metrics && metrics.length > 0 ? (
                metrics.map((m: any, idx) => {
                  const modelName = m?.model || m?.['Model Architecture'] || m?.Model || `Model ${idx + 1}`;
                  const statusName = m?.status || m?.Status || m?.['Evaluation Status'] || '';
                  const isSelected = statusName.toLowerCase().includes('best') || modelName.toLowerCase().includes('linear');
                  
                  const getVal = (...keys: string[]) => {
                    let raw: any = undefined;
                    for (const k of keys) {
                      if (m?.[k] !== undefined && m?.[k] !== null) {
                        raw = m[k];
                        break;
                      }
                    }
                    if (raw === undefined || raw === null) return '--';
                    const num = Number(raw);
                    return !isNaN(num) ? num.toFixed(2) : String(raw);
                  };

                  return (
                    <tr key={idx} className={isSelected ? 'bg-emerald-500/10 border-l-4 border-l-emerald-500' : ''}>
                      <td className={`font-semibold ${isSelected ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--text-primary)]'}`}>
                        {modelName}
                      </td>
                      <td className="font-mono text-[var(--text-secondary)]">{getVal('mae', 'MAE', 'Mean Absolute Error (MAE)')}</td>
                      <td className="font-mono text-[var(--text-secondary)]">{getVal('rmse', 'RMSE', 'Root Mean Squared Error (RMSE)')}</td>
                      <td className="font-mono text-[var(--text-secondary)]">{getVal('mape', 'MAPE', 'MAPE (%)', 'mape_pct')}%</td>
                      <td>
                        <span className={`badge ${isSelected ? 'in-store' : 'staff'}`}>
                          {statusName || (isSelected ? 'Selected Best Fit' : 'Benchmark Candidate')}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="text-center py-4 text-slate-400">
                    No metrics available. Please run an AI forecast query.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
