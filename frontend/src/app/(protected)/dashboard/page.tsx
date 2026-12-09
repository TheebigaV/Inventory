'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import {
  HiOutlineCube,
  HiOutlineCollection,
  HiOutlineSwitchHorizontal,
  HiOutlineExclamation,
  HiOutlineDatabase,
  HiOutlineCheckCircle,
  HiOutlineSparkles,
  HiOutlineRefresh,
  HiOutlineChartBar,
  HiOutlineChartPie,
  HiArrowRight,
} from 'react-icons/hi';

interface DashboardStats {
  total_items: number;
  total_cupboards: number;
  items_in_store: number;
  items_borrowed: number;
  items_damaged: number;
  items_missing: number;
  active_borrowings: number;
  total_quantity: number;
  recent_activities: Array<{
    id: number;
    action: string;
    description: string;
    created_at: string;
    user: { name: string };
  }>;
  low_stock_items: Array<{
    id: number;
    name: string;
    code: string;
    quantity: number;
    place: { name: string; cupboard: { name: string } };
  }>;
}

interface ReportSummary {
  sales_trend: Array<{ date: string; units: number | string }>;
  best_selling_products: Array<{
    item_id: number;
    name: string;
    category: string;
    current_quantity: number;
    total_sold: number;
  }>;
  period_outbound_units: number;
}

function AnimatedNumber({ value, duration = 550 }: { value: number; duration?: number }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const target = Number(value) || 0;
    if (target === 0) {
      setDisplay(0);
      return;
    }

    let frameId: number;
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * target));
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [value, duration]);

  return <>{display.toLocaleString()}</>;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [report, setReport] = useState<ReportSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, reportRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/reports/summary?period=weekly').catch(() => ({ data: null })),
      ]);
      setStats(statsRes.data);
      setReport(reportRes.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div className="space-y-2">
            <div className="h-8 w-44 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-4 w-64 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
          </div>
        </div>
        <div className="stats-grid">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="glass-card stat-card h-36 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const getActivityDotClass = (action: string) => {
    if (action.includes('CREATED')) return 'create';
    if (action.includes('UPDATED') || action.includes('QUANTITY')) return 'update';
    if (action.includes('DELETED')) return 'delete';
    if (action.includes('BORROW') || action.includes('RETURN')) return 'borrow';
    return 'create';
  };

  const statCards = [
    {
      label: 'Total Cupboards',
      value: stats?.total_cupboards || 0,
      color: 'purple',
      icon: <HiOutlineCube />,
      href: '/cupboards',
    },
    {
      label: 'Total Items',
      value: stats?.total_items || 0,
      color: 'blue',
      icon: <HiOutlineCollection />,
      href: '/items',
    },
    {
      label: 'In Store',
      value: stats?.items_in_store || 0,
      color: 'green',
      icon: <HiOutlineCheckCircle />,
      href: '/items',
    },
    {
      label: 'Active Borrowings',
      value: stats?.active_borrowings || 0,
      color: 'orange',
      icon: <HiOutlineSwitchHorizontal />,
      href: '/borrowings',
    },
    {
      label: 'Damaged Items',
      value: stats?.items_damaged || 0,
      color: 'red',
      icon: <HiOutlineExclamation />,
      href: '/items',
    },
    {
      label: 'Total Quantity',
      value: stats?.total_quantity || 0,
      color: 'cyan',
      icon: <HiOutlineDatabase />,
      href: '/stock-transactions',
    },
  ];

  const totalItemsSafe = Math.max(1, stats?.total_items || 0);
  const inStorePct = Math.round(((stats?.items_in_store || 0) / totalItemsSafe) * 100);
  const lowStockCount = stats?.low_stock_items?.length || 0;

  // Donut Chart Calculations
  const statusSegments = [
    { label: 'In Store', value: stats?.items_in_store || 0, color: '#10b981' },
    { label: 'Borrowed', value: stats?.items_borrowed || 0, color: '#f59e0b' },
    { label: 'Damaged', value: stats?.items_damaged || 0, color: '#ef4444' },
    { label: 'Missing', value: stats?.items_missing || 0, color: '#8b5cf6' },
  ];
  const segmentTotal = Math.max(1, statusSegments.reduce((sum, s) => sum + s.value, 0));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  // 7-Day Outbound Trend
  const trendData = report?.sales_trend || [];
  const maxTrendUnits = Math.max(1, ...trendData.map((d) => Number(d.units) || 0));

  // Top Moving Products
  const topProducts = report?.best_selling_products?.slice(0, 4) || [];
  const maxProductSold = Math.max(1, ...topProducts.map((p) => p.total_sold || 0));

  return (
    <div className="space-y-7">
      {/* Header + Quick Actions */}
      <div className="dash-fade-up flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="page-header !mb-0">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold mb-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Live Inventory Overview
          </div>
          <h2>Dashboard</h2>
          <p>Real-time snapshot of stock levels, borrowings, and warehouse activity</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/stock-transactions" className="btn btn-secondary btn-sm">
            <HiOutlineRefresh className="w-4 h-4" />
            Stock Movement
          </Link>
          <Link href="/borrowings" className="btn btn-secondary btn-sm">
            <HiOutlineSwitchHorizontal className="w-4 h-4" />
            Borrowings
          </Link>
          <Link href="/ai-forecast" className="btn btn-primary btn-sm">
            <HiOutlineSparkles className="w-4 h-4" />
            AI Forecast
          </Link>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="stats-grid !mb-0">
        {statCards.map((card, index) => (
          <Link
            key={card.label}
            href={card.href}
            className={`glass-card stat-card dash-stat-card dash-fade-up ${card.color} block group`}
            style={{ animationDelay: `${index * 55}ms` }}
          >
            <div className="flex items-start justify-between">
              <div className={`stat-icon ${card.color}`}>{card.icon}</div>
              <HiArrowRight className="w-4 h-4 text-[var(--text-secondary)] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200" />
            </div>
            <div className="stat-value">
              <AnimatedNumber value={card.value} />
            </div>
            <div className="stat-label">{card.label}</div>
          </Link>
        ))}
      </div>

      {/* Inventory Health Strip */}
      <div
        className="glass-card dash-fade-up p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
        style={{ animationDelay: '330ms' }}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-lg shrink-0">
            <HiOutlineCheckCircle />
          </div>
          <div>
            <div className="text-sm font-bold text-[var(--text-primary)]">
              Stock Availability Health: {inStorePct}% In Store
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              {stats?.items_in_store || 0} of {stats?.total_items || 0} SKUs ready •{' '}
              {lowStockCount > 0 ? `${lowStockCount} low-stock alert(s)` : 'No low-stock alerts'}
            </div>
          </div>
        </div>
        <div className="w-full md:w-72">
          <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-700 ease-out"
              style={{ width: `${Math.min(100, Math.max(4, inStorePct))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Charts & Diagrams Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 7-Day Outbound Bar Chart */}
        <div
          className="lg:col-span-7 glass-card dash-fade-up p-6 flex flex-col justify-between"
          style={{ animationDelay: '360ms' }}
        >
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                <HiOutlineChartBar className="w-5 h-5 text-emerald-500" />
                7-Day Outbound Trend
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Daily units issued or sold ({report?.period_outbound_units ?? 0} units total)
              </p>
            </div>
            <Link
              href="/reports"
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
            >
              Full Report <HiArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {trendData.length > 0 ? (
            <div className="relative h-48 flex items-end gap-3 pt-6 px-2 border-b border-[var(--border-color)]">
              {trendData.map((d, idx) => {
                const units = Number(d.units) || 0;
                const barHeightPx = Math.max(10, Math.round((units / maxTrendUnits) * 124));
                return (
                  <div
                    key={d.date}
                    className="flex-1 h-full flex flex-col justify-end items-center gap-1.5 group"
                  >
                    <span className="text-[11px] font-bold text-[var(--text-primary)] opacity-80 group-hover:opacity-100 group-hover:text-emerald-500 transition-all">
                      {units}
                    </span>
                    <div
                      className="w-full max-w-[44px] rounded-t-lg bg-gradient-to-t from-emerald-600 to-teal-400 group-hover:from-emerald-500 group-hover:to-emerald-300 shadow-sm transition-all duration-500 ease-out"
                      style={{
                        height: `${barHeightPx}px`,
                        transitionDelay: `${idx * 45}ms`,
                      }}
                      title={`${d.date}: ${units} units`}
                    />
                    <span className="text-[11px] font-medium text-[var(--text-secondary)] pb-2">
                      {d.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-48 flex items-center justify-center text-sm text-[var(--text-secondary)]">
              No outbound movement recorded in the last 7 days.
            </div>
          )}
        </div>

        {/* Inventory Status Donut + Top Movers */}
        <div
          className="lg:col-span-5 glass-card dash-fade-up p-6 flex flex-col justify-between gap-5"
          style={{ animationDelay: '410ms' }}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <HiOutlineChartPie className="w-5 h-5 text-indigo-500" />
              SKU Status Distribution
            </h3>
            <span className="text-xs text-[var(--text-secondary)]">{stats?.total_items || 0} SKUs</span>
          </div>

          <div className="flex items-center gap-6">
            {/* SVG Donut Ring */}
            <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="transparent"
                  stroke="var(--border-color)"
                  strokeWidth="14"
                />
                {statusSegments.map((seg) => {
                  const pct = seg.value / segmentTotal;
                  const dashArray = `${pct * circumference} ${circumference}`;
                  const dashOffset = -cumulativeOffset;
                  cumulativeOffset += pct * circumference;
                  if (seg.value === 0) return null;
                  return (
                    <circle
                      key={seg.label}
                      cx="64"
                      cy="64"
                      r={radius}
                      fill="transparent"
                      stroke={seg.color}
                      strokeWidth="14"
                      strokeDasharray={dashArray}
                      strokeDashoffset={dashOffset}
                      strokeLinecap="round"
                      className="transition-all duration-700 ease-out"
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl font-extrabold text-[var(--text-primary)] leading-none">
                  {inStorePct}%
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] mt-1">
                  In Store
                </span>
              </div>
            </div>

            {/* Legend */}
            <div className="flex-1 space-y-2">
              {statusSegments.map((seg) => (
                <div key={seg.label} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="text-[var(--text-secondary)] font-medium">{seg.label}</span>
                  </div>
                  <span className="font-bold text-[var(--text-primary)]">{seg.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Top Moving Items Mini Horizontal Bars */}
          {topProducts.length > 0 && (
            <div className="pt-4 border-t border-[var(--border-color)] space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Top Moving Items (7d)
              </div>
              {topProducts.map((p) => {
                const widthPct = Math.max(8, Math.round((p.total_sold / maxProductSold) * 100));
                return (
                  <div key={p.item_id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[var(--text-primary)] truncate pr-2">{p.name}</span>
                      <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                        {p.total_sold} out
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-700 ease-out"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Main Content Panels */}
      <div className="grid-2">
        {/* Recent Activity */}
        <div
          className="glass-card dash-fade-up overflow-hidden"
          style={{ padding: 0, animationDelay: '460ms' }}
        >
          <div
            className="flex items-center justify-between"
            style={{ padding: '18px 24px', borderBottom: '1px solid var(--border-color)' }}
          >
            <h3 className="text-base font-bold text-[var(--text-primary)]">Recent Activity</h3>
            <Link
              href="/stock-transactions"
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
            >
              View Movements <HiArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {stats?.recent_activities?.length ? (
            <div>
              {stats.recent_activities.map((act, idx) => (
                <div
                  key={act.id}
                  className="activity-item dash-fade-up"
                  style={{ animationDelay: `${480 + idx * 40}ms` }}
                >
                  <div className={`activity-dot ${getActivityDotClass(act.action)}`}></div>
                  <div className="min-w-0 flex-1">
                    <div className="activity-text text-[var(--text-primary)]">{act.description}</div>
                    <div className="activity-time">
                      by {act.user?.name || 'System'} • {new Date(act.created_at).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No recent activity</p>
            </div>
          )}
        </div>

        {/* Low Stock Items */}
        <div
          className="glass-card dash-fade-up overflow-hidden"
          style={{ padding: 0, animationDelay: '500ms' }}
        >
          <div
            className="flex items-center justify-between"
            style={{ padding: '18px 24px', borderBottom: '1px solid var(--border-color)' }}
          >
            <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <HiOutlineExclamation className="w-5 h-5 text-amber-500" />
              Low Stock Alerts
            </h3>
            <Link
              href="/ai-forecast"
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
            >
              AI Reorder <HiArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {stats?.low_stock_items?.length ? (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Location</th>
                    <th className="text-right">Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.low_stock_items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="font-semibold text-[var(--text-primary)]">{item.name}</div>
                        <div className="text-xs font-mono text-[var(--text-secondary)]">{item.code}</div>
                      </td>
                      <td className="text-xs text-[var(--text-secondary)]">
                        {item.place?.cupboard?.name} → {item.place?.name}
                      </td>
                      <td className="text-right">
                        <span className={`badge ${item.quantity <= 3 ? 'damaged' : 'borrowed'}`}>
                          {item.quantity} left
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <HiOutlineCheckCircle className="mx-auto text-emerald-500 !opacity-70" />
              <h3>All Items Well Stocked</h3>
              <p>No items are currently below the low-stock threshold.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
