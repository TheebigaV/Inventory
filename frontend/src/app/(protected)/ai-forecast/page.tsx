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
            <p className="font-semibold text-white">AI Executive Insight</p>
            <p className="text-slate-300 mt-0.5">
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
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 mb-4 border-b border-slate-800">
          <div>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <HiOutlineTrendingUp className="text-emerald-400" />
              Proactive Stockout &amp; Reorder Intelligence
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Real-time demand velocity, days-to-stockout, festive/seasonal multipliers, and AI explanations
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-400">Season / Festive Mode:</label>
            <select
              value={seasonMode}
              onChange={(e) => {
                setSeasonMode(e.target.value);
                fetchAllForecasts(e.target.value);
              }}
              className="px-3 py-1.5 text-sm rounded-lg bg-slate-900 border border-slate-700 text-white"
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
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-center">
              <p className="text-xs text-red-400">Stockout Imminent</p>
              <p className="text-xl font-bold text-red-400">{forecastSummary.stockout_imminent}</p>
            </div>
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-center">
              <p className="text-xs text-amber-400">Low Stock</p>
              <p className="text-xl font-bold text-amber-400">{forecastSummary.low_stock}</p>
            </div>
            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-center">
              <p className="text-xs text-blue-400">Overstocked</p>
              <p className="text-xl font-bold text-blue-400">{forecastSummary.overstocked}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-500/10 border border-slate-500/20 text-center">
              <p className="text-xs text-slate-400">Dead Stock</p>
              <p className="text-xl font-bold text-slate-300">{forecastSummary.dead_stock}</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center">
              <p className="text-xs text-emerald-400">Optimal</p>
              <p className="text-xl font-bold text-emerald-400">{forecastSummary.optimal}</p>
            </div>
          </div>
        )}

        {forecastLoading ? (
          <p className="text-sm text-slate-400 py-6 text-center">Analyzing historical inventory trends...</p>
        ) : allForecasts.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400 uppercase">
                  <th className="py-2 pr-3">Item</th>
                  <th className="py-2 pr-3">Stock</th>
                  <th className="py-2 pr-3">Daily Demand</th>
                  <th className="py-2 pr-3">Days Left</th>
                  <th className="py-2 pr-3">Reorder</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Confidence</th>
                  <th className="py-2">AI Explanation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {allForecasts.slice(0, 10).map((f) => (
                  <tr key={f.item_id}>
                    <td className="py-2.5 pr-3 font-medium text-white">{f.item_name}</td>
                    <td className="py-2.5 pr-3">{f.current_quantity}</td>
                    <td className="py-2.5 pr-3">{f.forecast_daily_demand}/day</td>
                    <td className="py-2.5 pr-3">
                      {f.days_until_stockout !== null ? `${f.days_until_stockout}d` : '—'}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-emerald-400">
                      <div className="flex flex-col gap-1">
                        <span>
                          {f.recommended_reorder_quantity > 0
                            ? `+${f.recommended_reorder_quantity} (${f.reorder_timing})`
                            : f.reorder_timing}
                        </span>
                        {f.recommended_reorder_quantity > 0 && (
                          <button
                            type="button"
                            onClick={() => handleApplyReorder(f.item_id, f.recommended_reorder_quantity, f.item_name)}
                            disabled={reorderingId === f.item_id}
                            className="px-2 py-1 text-xs rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium w-fit disabled:opacity-50"
                          >
                            {reorderingId === f.item_id ? 'Applying...' : 'Apply AI Reorder'}
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          f.stock_status === 'STOCKOUT_IMMINENT'
                            ? 'bg-red-500/20 text-red-400'
                            : f.stock_status === 'LOW_STOCK'
                            ? 'bg-amber-500/20 text-amber-400'
                            : f.stock_status === 'OVERSTOCKED'
                            ? 'bg-blue-500/20 text-blue-400'
                            : f.stock_status === 'DEAD_STOCK'
                            ? 'bg-slate-600/30 text-slate-300'
                            : 'bg-emerald-500/20 text-emerald-400'
                        }`}
                      >
                        {f.stock_status}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/20 text-cyan-400">
                        {f.confidence_score ?? 75}% ({f.confidence_label ?? 'Medium'})
                      </span>
                    </td>
                    <td className="py-2.5 text-xs text-slate-300 max-w-md">{f.explanation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-400 py-4 text-center">No items found to forecast.</p>
        )}

        {/* Visual Comparison Chart: Current Stock vs Predicted 30-Day Demand */}
        {allForecasts.length > 0 && (
          <div className="mt-6 pt-5 border-t border-slate-800">
            <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <HiOutlineChartBar className="text-cyan-400" />
              Current Stock vs. Predicted 30-Day Demand
            </h4>
            <div className="space-y-3">
              {allForecasts.slice(0, 6).map((f) => {
                const maxVal = Math.max(1, f.current_quantity, f.predicted_30d_demand);
                const stockPct = Math.round((f.current_quantity / maxVal) * 100);
                const demandPct = Math.round((f.predicted_30d_demand / maxVal) * 100);
                return (
                  <div key={f.item_id} className="text-xs">
                    <div className="flex justify-between mb-1">
                      <span className="font-medium text-white">{f.item_name}</span>
                      <span className="text-slate-400">
                        Stock: {f.current_quantity} | 30d Demand: {f.predicted_30d_demand}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="w-full bg-slate-800/60 rounded-full h-2 overflow-hidden">
                        <div className="bg-cyan-400 h-2 rounded-full" style={{ width: `${stockPct}%` }} />
                      </div>
                      <div className="w-full bg-slate-800/60 rounded-full h-2 overflow-hidden">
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
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-800">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <HiOutlineChartBar className="text-emerald-400" /> Forecast Parameters
            </h3>
            {items.length > 0 && (
              <select
                value={selectedItemId}
                onChange={(e) => handleSelectItem(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 outline-none focus:border-emerald-500"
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
              <div className="glass-card p-6 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 border-emerald-500/30">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                    Predicted Demand ({seasonality || 'Selected Season'})
                  </span>
                  {getRiskBadge(result.stockout_risk)}
                </div>

                <div className="flex items-baseline gap-3 mb-4">
                  <span className="text-5xl font-extrabold text-emerald-400">
                    {result.predicted_units_sold}
                  </span>
                  <span className="text-slate-400 font-medium text-sm">Units Sold Expected</span>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800">
                  <div>
                    <div className="text-xs text-slate-400 mb-1">Current Inventory</div>
                    <div className="text-2xl font-bold text-slate-200">{result.current_inventory} units</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 mb-1">Recommended Reorder</div>
                    <div className="text-2xl font-bold text-emerald-400">
                      +{result.recommended_reorder_quantity} units
                    </div>
                  </div>
                </div>
              </div>

              {/* Status Details */}
              <div className="glass-card p-5">
                <h4 className="text-sm font-semibold mb-3 flex items-center gap-2 text-slate-300">
                  <HiOutlineShieldCheck className="text-emerald-400" /> AI Inventory Recommendation
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed">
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
              <h4 className="text-base font-bold text-slate-200 mb-1">Ready for Prediction</h4>
              <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                Fill out the parameters on the left or select an item to auto-fill, then click <strong className="text-emerald-400">Run AI Demand Forecast</strong> to generate real-time AI predictions.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Model Benchmark Performance Table */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold flex items-center gap-2">
              <HiOutlineTrendingUp className="text-emerald-400" /> AI Model Evaluation Benchmarks
            </h3>
            <p className="text-xs text-slate-400 mt-1">Comparative evaluation metrics from thesis interim report</p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-800 text-emerald-400 border border-slate-700">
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
                      <td style={{ fontWeight: 600, color: isSelected ? '#34d399' : '#f1f5f9' }}>
                        {modelName}
                      </td>
                      <td className="font-mono text-slate-300">{getVal('mae', 'MAE', 'Mean Absolute Error (MAE)')}</td>
                      <td className="font-mono text-slate-300">{getVal('rmse', 'RMSE', 'Root Mean Squared Error (RMSE)')}</td>
                      <td className="font-mono text-slate-300">{getVal('mape', 'MAPE', 'MAPE (%)', 'mape_pct')}%</td>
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
