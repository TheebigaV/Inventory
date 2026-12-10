'use client';

import { useState, useEffect, useMemo } from 'react';
import api from '@/lib/api';
import {
  HiOutlineGlobe,
  HiOutlinePlay,
  HiOutlinePause,
  HiOutlineRefresh,
  HiOutlineTruck,
  HiOutlineCube,
  HiOutlineSwitchHorizontal,
  HiOutlineExclamation,
  HiOutlineSparkles,
  HiOutlineShieldCheck,
} from 'react-icons/hi';

interface ItemRecord {
  id: number;
  name: string;
  code: string;
  quantity: number;
  status: string;
  category?: { id: number; name: string } | null;
  supplier?: { id: number; name: string } | null;
  place?: {
    id: number;
    name: string;
    cupboard?: { id: number; name: string };
  };
}

interface PlaceSlot {
  id: number;
  name: string;
  items?: ItemRecord[];
}

interface CupboardRecord {
  id: number;
  name: string;
  description: string | null;
  places?: PlaceSlot[];
}

interface SupplierRecord {
  id: number;
  name: string;
  contact_person?: string | null;
}

interface CategoryRecord {
  id: number;
  name: string;
}

interface ForecastRecord {
  item_id: number;
  forecast_daily_demand: number;
  stock_status: string;
}

type SimScenario = 'normal' | 'festive' | 'restock';

export default function WarehouseSimPage() {
  const [cupboards, setCupboards] = useState<CupboardRecord[]>([]);
  const [items, setItems] = useState<ItemRecord[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [forecasts, setForecasts] = useState<ForecastRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<'flow' | 'ripple'>('flow');

  // 1. 2D Warehouse Flow Simulator State
  const [playing, setPlaying] = useState(true);
  const [scenario, setScenario] = useState<SimScenario>('normal');
  const [simHour, setSimHour] = useState(0);
  const [simQuantities, setSimQuantities] = useState<Record<number, number>>({});
  const [inboundCount, setInboundCount] = useState(0);
  const [outboundCount, setOutboundCount] = useState(0);
  const [flowEvents, setFlowEvents] = useState<Array<{ id: number; text: string; type: 'in' | 'out' }>>([]);

  // 2. Supply Chain Ripple Graph State
  const [disruptedSupplierId, setDisruptedSupplierId] = useState<number | null>(null);
  const [delayDays, setDelayDays] = useState<number>(7);
  const [bulkBorrowSurge, setBulkBorrowSurge] = useState<boolean>(false);

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      const [cupRes, itemRes, supRes, catRes, fcRes] = await Promise.all([
        api.get('/cupboards'),
        api.get('/items'),
        api.get('/suppliers'),
        api.get('/categories'),
        api.get('/ai/forecast-all?season=normal').catch(() => ({ data: { forecasts: [] } })),
      ]);
      setCupboards(cupRes.data || []);
      const loadedItems: ItemRecord[] = itemRes.data || [];
      setItems(loadedItems);
      setSuppliers(supRes.data || []);
      setCategories(catRes.data || []);
      setForecasts(fcRes.data?.forecasts || []);

      const initialQty: Record<number, number> = {};
      loadedItems.forEach((i) => {
        initialQty[i.id] = i.quantity;
      });
      setSimQuantities(initialQty);

      if (supRes.data?.length > 0) {
        setDisruptedSupplierId(supRes.data[0].id);
      }
    } catch (e) {
      console.error('Failed to load simulation data', e);
    } finally {
      setLoading(false);
    }
  };

  const demandMap = useMemo(() => {
    const map: Record<number, number> = {};
    forecasts.forEach((f) => {
      map[f.item_id] = f.forecast_daily_demand || 0;
    });
    return map;
  }, [forecasts]);

  const resetFlowSim = (nextScenario?: SimScenario) => {
    const resetQty: Record<number, number> = {};
    items.forEach((i) => {
      resetQty[i.id] = i.quantity;
    });
    setSimQuantities(resetQty);
    setSimHour(0);
    setInboundCount(0);
    setOutboundCount(0);
    setFlowEvents([]);
    if (nextScenario) setScenario(nextScenario);
    setPlaying(true);
  };

  // Simulation Tick Loop (every 950ms when playing)
  useEffect(() => {
    if (!playing || activeTab !== 'flow' || items.length === 0) return;

    const timer = setInterval(() => {
      setSimHour((h) => (h >= 24 ? 1 : h + 1));

      setSimQuantities((prev) => {
        const next = { ...prev };
        let tickIn = 0;
        let tickOut = 0;
        const tickEvents: Array<{ id: number; text: string; type: 'in' | 'out' }> = [];

        items.forEach((item, idx) => {
          const current = next[item.id] ?? item.quantity;
          const baseDaily = Math.max(1, demandMap[item.id] ?? 1);

          if (scenario === 'festive') {
            // Heavy outbound surge with NO auto-restock -> triggers amber/red shelf bottlenecks
            const outStep = ((idx + simHour) % 2 === 0) ? Math.max(1, Math.ceil(baseDaily * 1.4)) : 1;
            const updated = Math.max(0, current - outStep);
            const moved = current - updated;
            tickOut += moved;
            if (moved > 0 && tickEvents.length < 2) {
              tickEvents.push({ id: Date.now() + idx, text: `-${moved} ${item.name} dispatched`, type: 'out' });
            }
            next[item.id] = updated;
          } else if (scenario === 'restock') {
            // Inbound restock wave -> replenishes low items rapidly
            let updated = current;
            if (updated < 40) {
              const restockQty = 12;
              updated += restockQty;
              tickIn += restockQty;
              if (tickEvents.length < 2) {
                tickEvents.push({ id: Date.now() + idx, text: `+${restockQty} ${item.name} restocked`, type: 'in' });
              }
            }
            next[item.id] = updated;
          } else {
            // Normal day: balanced steady flow
            const outStep = ((idx + simHour) % 3 === 0) ? Math.max(1, Math.round(baseDaily * 0.5)) : 0;
            let updated = Math.max(0, current - outStep);
            const movedOut = current - updated;
            tickOut += movedOut;
            if (movedOut > 0 && tickEvents.length < 2) {
              tickEvents.push({ id: Date.now() + idx, text: `-${movedOut} ${item.name} sold`, type: 'out' });
            }
            if (updated <= 2) {
              const normalIn = 6;
              updated += normalIn;
              tickIn += normalIn;
              tickEvents.push({ id: Date.now() + idx + 99, text: `+${normalIn} ${item.name} received`, type: 'in' });
            }
            next[item.id] = updated;
          }
        });

        setInboundCount((c) => c + tickIn);
        setOutboundCount((c) => c + tickOut);
        if (tickEvents.length > 0) {
          setFlowEvents((prevEvents) => [...tickEvents, ...prevEvents].slice(0, 4));
        }
        return next;
      });
    }, 850);

    return () => clearInterval(timer);
  }, [playing, activeTab, scenario, items, demandMap, simHour]);

  // Compute shelf heat-map metrics
  const shelfSnapshots = useMemo(() => {
    const list: Array<{
      cupboardName: string;
      place: PlaceSlot;
      liveUnits: number;
      initialUnits: number;
      heat: 'healthy' | 'warning' | 'critical' | 'empty';
    }> = [];

    cupboards.forEach((c) => {
      (c.places || []).forEach((p) => {
        const slotItems = p.items || [];
        const initialUnits = slotItems.reduce((s, i) => s + (i.quantity || 0), 0);
        const liveUnits = slotItems.reduce((s, i) => s + (simQuantities[i.id] ?? i.quantity ?? 0), 0);

        let heat: 'healthy' | 'warning' | 'critical' | 'empty' = 'healthy';
        if (slotItems.length === 0) {
          heat = 'empty';
        } else if (slotItems.some((i) => (simQuantities[i.id] ?? i.quantity) === 0)) {
          heat = 'critical';
        } else if (slotItems.some((i) => (simQuantities[i.id] ?? i.quantity) <= 6)) {
          heat = 'warning';
        }

        list.push({
          cupboardName: c.name,
          place: p,
          liveUnits,
          initialUnits,
          heat,
        });
      });
    });

    return list;
  }, [cupboards, simQuantities]);

  const bottleneckCount = shelfSnapshots.filter((s) => s.heat === 'critical' || s.heat === 'warning').length;
  const totalLiveUnits = shelfSnapshots.reduce((s, x) => s + x.liveUnits, 0);

  // Supply Chain Ripple Analysis
  const rippleAnalysis = useMemo(() => {
    const affectedItemIds = new Set<number>();
    const criticalItemIds = new Set<number>();
    const affectedCategoryIds = new Set<number>();
    const affectedPlaceIds = new Set<number>();

    items.forEach((item) => {
      const fromDisruptedSupplier = disruptedSupplierId !== null && item.supplier?.id === disruptedSupplierId;
      const daily = demandMap[item.id] ?? 0.8;
      const projectedNeed = daily * delayDays + (bulkBorrowSurge ? 5 : 0);
      const willStockout = item.quantity < projectedNeed || item.quantity <= 5;

      if (fromDisruptedSupplier || (bulkBorrowSurge && item.quantity <= 15)) {
        affectedItemIds.add(item.id);
        if (willStockout) criticalItemIds.add(item.id);
        if (item.category?.id) affectedCategoryIds.add(item.category.id);
        if (item.place?.id) affectedPlaceIds.add(item.place.id);
      }
    });

    const uniquePlaces: Array<{ id: number; name: string; cupboardName: string }> = [];
    const seen = new Set<number>();
    items.forEach((i) => {
      if (i.place?.id && !seen.has(i.place.id)) {
        seen.add(i.place.id);
        uniquePlaces.push({
          id: i.place.id,
          name: i.place.name,
          cupboardName: i.place.cupboard?.name || 'Warehouse',
        });
      }
    });

    return {
      affectedItemIds,
      criticalItemIds,
      affectedCategoryIds,
      affectedPlaceIds,
      uniquePlaces,
    };
  }, [items, disruptedSupplierId, delayDays, bulkBorrowSurge, demandMap]);

  if (loading) {
    return <div className="loading-container"><div className="spinner"></div></div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="dash-fade-up flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="page-header !mb-0">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold mb-2">
            <HiOutlineSparkles className="w-3.5 h-3.5" /> Interactive Visual Simulation
          </div>
          <h2>Warehouse Flow &amp; Supply Ripple Simulator</h2>
          <p>Live 2D floor-map heat-map &amp; supply chain disruption dependency graph</p>
        </div>

        {/* Mode Switcher */}
        <div className="inline-flex rounded-xl p-1 bg-slate-100 dark:bg-slate-800/80 border border-[var(--border-color)] self-start">
          <button
            type="button"
            onClick={() => setActiveTab('flow')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'flow'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <HiOutlineGlobe className="w-4 h-4" /> 2D Warehouse Flow
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ripple')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'ripple'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <HiOutlineTruck className="w-4 h-4" /> Supply Chain Ripple Graph
          </button>
        </div>
      </div>

      {activeTab === 'flow' ? (
        /* ==================== 1. 2D WAREHOUSE FLOW & HEAT-MAP ==================== */
        <div className="space-y-5 dash-fade-up">
          {/* Controls + Live Telemetry */}
          <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className={`btn btn-sm ${playing ? 'btn-secondary' : 'btn-primary'}`}
              >
                {playing ? <><HiOutlinePause className="w-4 h-4" /> Pause</> : <><HiOutlinePlay className="w-4 h-4" /> Play Flow</>}
              </button>
              <button type="button" onClick={() => resetFlowSim()} className="btn btn-secondary btn-sm">
                <HiOutlineRefresh className="w-4 h-4" /> Reset
              </button>

              <select
                value={scenario}
                onChange={(e) => resetFlowSim(e.target.value as SimScenario)}
                className="form-select !w-auto !py-1.5 text-xs font-semibold"
              >
                <option value="normal">Scenario: Normal Day (1.0x)</option>
                <option value="festive">Scenario: Festive Rush (1.8x Outbound)</option>
                <option value="restock">Scenario: Inbound Restock Wave</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="px-3 py-1.5 rounded-lg bg-slate-500/10">
                <span className="text-[var(--text-secondary)]">Sim Hour: </span>
                <strong className="text-[var(--text-primary)]">H{simHour}/24</strong>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                Inbound: <strong>+{inboundCount}</strong>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                Outbound: <strong>-{outboundCount}</strong>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400">
                Hot Shelves: <strong>{bottleneckCount}</strong>
              </div>
            </div>
          </div>

          {/* 2D Animated Floor Plan */}
          <div className="glass-card p-6 overflow-hidden space-y-5">
            {/* 24-Hour Timeline Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px] font-semibold text-[var(--text-secondary)]">
                <span>24-Hour Warehouse Cycle</span>
                <span>Hour {simHour} of 24</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400 transition-all duration-500"
                  style={{ width: `${Math.round((simHour / 24) * 100)}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              {/* Left Zone: Receiving Dock (Inbound) */}
              <div className={`lg:col-span-3 rounded-2xl border-2 border-emerald-500/40 bg-emerald-500/5 p-5 text-center space-y-3 relative transition-all duration-300 ${playing ? 'sim-glow-emerald' : ''}`}>
                <div className={`w-12 h-12 mx-auto rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-2xl ${playing ? 'sim-float-active' : ''}`}>
                  <HiOutlineTruck />
                </div>
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">Receiving Dock</div>
                  <div className="text-xs text-[var(--text-secondary)]">Supplier Inbound &amp; Restocks</div>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                  <span className={`w-2 h-2 rounded-full bg-emerald-500 ${playing ? 'animate-ping' : ''}`} />
                  +{inboundCount} units received
                </div>
              </div>

              {/* Conveyor Belt 1: Inbound -> Warehouse */}
              <div className="hidden lg:flex lg:col-span-1 flex-col items-center justify-center relative h-16">
                <div className="w-full h-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 relative overflow-hidden flex items-center px-2">
                  {playing && (
                    <>
                      <div className="sim-crate-1 absolute w-5 h-5 rounded-md bg-emerald-500 text-white text-[9px] font-bold flex items-center justify-center shadow">
                        +IN
                      </div>
                      <div className="sim-crate-2 absolute w-5 h-5 rounded-md bg-teal-500 text-white text-[9px] font-bold flex items-center justify-center shadow">
                        +IN
                      </div>
                    </>
                  )}
                </div>
                <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 mt-1">Inbound Belt</span>
              </div>

              {/* Center Zone: Real Cupboards & Shelf Heat-Map */}
              <div className="lg:col-span-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                    <HiOutlineCube className="text-indigo-500" /> Live Shelf Heat-Map
                  </span>
                  <span className="text-xs font-bold text-[var(--text-primary)]">{totalLiveUnits} units</span>
                </div>

                <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {shelfSnapshots.map((snap) => {
                    const heatStyles =
                      snap.heat === 'critical'
                        ? 'border-red-500/50 bg-red-500/10 sim-disrupted-node'
                        : snap.heat === 'warning'
                        ? 'border-amber-500/45 bg-amber-500/10'
                        : snap.heat === 'empty'
                        ? 'border-slate-300 dark:border-slate-700 border-dashed bg-slate-500/5'
                        : 'border-emerald-500/35 bg-emerald-500/10';

                    const barColor =
                      snap.heat === 'critical'
                        ? 'bg-red-500'
                        : snap.heat === 'warning'
                        ? 'bg-amber-500'
                        : 'bg-emerald-500';

                    const pct = snap.initialUnits > 0
                      ? Math.min(100, Math.round((snap.liveUnits / Math.max(snap.initialUnits, snap.liveUnits)) * 100))
                      : 0;

                    return (
                      <div
                        key={snap.place.id}
                        className={`rounded-xl border p-3 transition-all duration-300 ${heatStyles}`}
                      >
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-bold text-[var(--text-primary)] truncate">
                            {snap.cupboardName} → {snap.place.name}
                          </span>
                          <span className="font-mono font-bold text-[var(--text-primary)] shrink-0 ml-2">
                            {snap.liveUnits} u
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden mb-2">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {[...(snap.place.items || [])]
                            .sort((a, b) => (simQuantities[a.id] ?? a.quantity) - (simQuantities[b.id] ?? b.quantity))
                            .map((it) => {
                              const qty = simQuantities[it.id] ?? it.quantity;
                              const chipColor =
                                qty === 0
                                  ? 'bg-red-500/20 border-red-500/40 text-red-600 dark:text-red-300'
                                  : qty <= 6
                                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-700 dark:text-amber-300'
                                  : 'bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-secondary)]';
                              return (
                                <span
                                  key={it.id}
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-medium border transition-colors ${chipColor}`}
                                >
                                  {it.name}: <strong className="text-[var(--text-primary)]">{qty}</strong>
                                </span>
                              );
                            })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Conveyor Belt 2: Warehouse -> Dispatch/Borrowing */}
              <div className="hidden lg:flex lg:col-span-1 flex-col items-center justify-center relative h-16">
                <div className="w-full h-8 rounded-full bg-amber-500/10 border border-amber-500/30 relative overflow-hidden flex items-center px-2">
                  {playing && (
                    <>
                      <div className="sim-crate-1 absolute w-5 h-5 rounded-md bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center shadow">
                        OUT
                      </div>
                      <div className="sim-crate-2 absolute w-5 h-5 rounded-md bg-orange-500 text-white text-[9px] font-bold flex items-center justify-center shadow">
                        OUT
                      </div>
                    </>
                  )}
                </div>
                <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 mt-1">Dispatch Belt</span>
              </div>

              {/* Right Zone: Dispatch & Borrowing Bay (Outbound) */}
              <div className={`lg:col-span-3 rounded-2xl border-2 border-amber-500/40 bg-amber-500/5 p-5 text-center space-y-3 transition-all duration-300 ${playing ? 'sim-glow-amber' : ''}`}>
                <div className={`w-12 h-12 mx-auto rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center text-2xl ${playing ? 'sim-float-active' : ''}`}>
                  <HiOutlineSwitchHorizontal />
                </div>
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">Dispatch &amp; Borrowing Bay</div>
                  <div className="text-xs text-[var(--text-secondary)]">Retail Sales &amp; Third-Party Loans</div>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-xs font-bold">
                  <span className={`w-2 h-2 rounded-full bg-amber-500 ${playing ? 'animate-ping' : ''}`} />
                  -{outboundCount} units dispatched
                </div>
              </div>
            </div>

            {/* Live Movement Event Ticker */}
            {flowEvents.length > 0 && (
              <div className="pt-3 border-t border-[var(--border-color)] flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mr-1">
                  Live Flow Feed:
                </span>
                {flowEvents.map((ev) => (
                  <span
                    key={ev.id}
                    className={`sim-ticker-item px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                      ev.type === 'in'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {ev.text}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ==================== 2. SUPPLY CHAIN DISRUPTION RIPPLE GRAPH ==================== */
        <div className="space-y-5 dash-fade-up">
          {/* Disruption Controls */}
          <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                  Disrupted Supplier
                </label>
                <select
                  value={disruptedSupplierId ?? ''}
                  onChange={(e) => setDisruptedSupplierId(e.target.value ? Number(e.target.value) : null)}
                  className="form-select !py-1.5 text-xs font-semibold"
                >
                  <option value="">-- No Supplier Outage --</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                  Delay Duration: {delayDays} Days
                </label>
                <input
                  type="range"
                  min={1}
                  max={21}
                  value={delayDays}
                  onChange={(e) => setDelayDays(Number(e.target.value))}
                  className="w-36 accent-red-500 cursor-pointer"
                />
              </div>

              <button
                type="button"
                onClick={() => setBulkBorrowSurge((v) => !v)}
                className={`btn btn-sm mt-4 ${bulkBorrowSurge ? 'btn-danger' : 'btn-secondary'}`}
              >
                <HiOutlineSwitchHorizontal className="w-4 h-4" />
                {bulkBorrowSurge ? 'Bulk Borrowing Surge: ON' : 'Simulate Borrowing Surge'}
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="badge damaged">
                {rippleAnalysis.criticalItemIds.size} Critical Stockouts
              </span>
              <span className="badge borrowed">
                {rippleAnalysis.affectedItemIds.size} Affected SKUs
              </span>
              <span className="badge admin">
                {rippleAnalysis.affectedPlaceIds.size} Impacted Shelves
              </span>
            </div>
          </div>

          {/* 4-Tier Interactive Ripple Dependency Graph */}
          <div className="glass-card p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
              {/* Tier 1: Suppliers */}
              <div className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] pb-2 border-b border-[var(--border-color)]">
                  1. Suppliers
                </div>
                {suppliers.map((sup) => {
                  const isDown = disruptedSupplierId === sup.id;
                  return (
                    <button
                      key={sup.id}
                      type="button"
                      onClick={() => setDisruptedSupplierId(isDown ? null : sup.id)}
                      className={`w-full text-left p-3 rounded-xl border transition-all ${
                        isDown
                          ? 'border-red-500 bg-red-500/15 sim-disrupted-node'
                          : 'border-emerald-500/30 bg-emerald-500/5 hover:border-emerald-500'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--text-primary)] truncate">{sup.name}</span>
                        <span className={`badge !text-[10px] ${isDown ? 'damaged' : 'in-store'}`}>
                          {isDown ? `Delayed ${delayDays}d` : 'Online'}
                        </span>
                      </div>
                      {sup.contact_person && (
                        <div className="text-[11px] text-[var(--text-secondary)] mt-1">{sup.contact_person}</div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Tier 2: Categories */}
              <div className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] pb-2 border-b border-[var(--border-color)]">
                  2. Categories
                </div>
                {categories.map((cat) => {
                  const isHit = rippleAnalysis.affectedCategoryIds.has(cat.id);
                  return (
                    <div
                      key={cat.id}
                      className={`p-3 rounded-xl border transition-all ${
                        isHit
                          ? 'border-amber-500 bg-amber-500/15'
                          : 'border-[var(--border-color)] bg-[var(--bg-primary)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--text-primary)]">{cat.name}</span>
                        <span className={`w-2.5 h-2.5 rounded-full ${isHit ? 'bg-amber-500 animate-ping' : 'bg-emerald-500'}`} />
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] mt-1">
                        {isHit ? 'Supply ripple detected' : 'Normal supply flow'}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Tier 3: Items (SKUs) */}
              <div className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] pb-2 border-b border-[var(--border-color)]">
                  3. Affected SKUs
                </div>
                <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                  {items.map((item) => {
                    const isCritical = rippleAnalysis.criticalItemIds.has(item.id);
                    const isAffected = rippleAnalysis.affectedItemIds.has(item.id);
                    return (
                      <div
                        key={item.id}
                        className={`p-2.5 rounded-xl border transition-all ${
                          isCritical
                            ? 'border-red-500 bg-red-500/15 sim-disrupted-node'
                            : isAffected
                            ? 'border-amber-500 bg-amber-500/15'
                            : 'border-[var(--border-color)] bg-[var(--bg-primary)] opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[var(--text-primary)] truncate">{item.name}</span>
                          <span className="font-mono font-bold text-[var(--text-primary)] ml-2">{item.quantity}u</span>
                        </div>
                        <div className="text-[10px] text-[var(--text-secondary)] mt-0.5 flex items-center justify-between">
                          <span>{item.supplier?.name || 'No supplier'}</span>
                          {isCritical ? (
                            <span className="text-red-500 font-bold flex items-center gap-0.5">
                              <HiOutlineExclamation /> Stockout Risk
                            </span>
                          ) : isAffected ? (
                            <span className="text-amber-500 font-semibold">Impacted</span>
                          ) : (
                            <span className="text-emerald-500 flex items-center gap-0.5">
                              <HiOutlineShieldCheck /> Safe
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Tier 4: Cupboard Shelves */}
              <div className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] pb-2 border-b border-[var(--border-color)]">
                  4. Impacted Shelves
                </div>
                {rippleAnalysis.uniquePlaces.map((pl) => {
                  const isHit = rippleAnalysis.affectedPlaceIds.has(pl.id);
                  return (
                    <div
                      key={pl.id}
                      className={`p-3 rounded-xl border transition-all ${
                        isHit
                          ? 'border-red-500/60 bg-red-500/10'
                          : 'border-emerald-500/30 bg-emerald-500/5'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          {pl.cupboardName} → {pl.name}
                        </span>
                        <span className={`badge !text-[10px] ${isHit ? 'damaged' : 'in-store'}`}>
                          {isHit ? 'At Risk' : 'Stable'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

