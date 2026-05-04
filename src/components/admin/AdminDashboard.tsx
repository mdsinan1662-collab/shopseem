'use client';

import React, { useEffect, useState } from 'react';

interface AnalyticsData {
  revenue: { today: number; this_week: number; this_month: number; total: number };
  orders: { today: number; pending: number; processing: number; delivered: number };
  customers: { total: number; new_today: number };
  top_products: Array<{ product: { name_en: string; slug: string }; total_sold: number; revenue: number }>;
  conversion_rate: number;
  avg_order_value: number;
}

const STAT_CARDS = [
  { key: 'revenue_today',    label: "Today's Revenue",    icon: '💰', color: '#FD4DA1', bg: '#FFF0F8' },
  { key: 'orders_today',     label: "Today's Orders",     icon: '📦', color: '#2E5C4E', bg: '#F0FDF4' },
  { key: 'customers_total',  label: 'Total Customers',    icon: '👥', color: '#2563EB', bg: '#EFF6FF' },
  { key: 'avg_order_value',  label: 'Avg. Order Value',   icon: '📊', color: '#D97706', bg: '#FFFBEB' },
];

function StatCard({ label, value, icon, color, bg, trend }: any) {
  return (
    <div className="card p-5 space-y-3">
      <div className="flex items-start justify-between">
        <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-xl" style={{ background: bg }}>
          {icon}
        </div>
        {trend !== undefined && (
          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${trend >= 0 ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
            {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div>
        <p className="text-2xl font-bold" style={{ color }}>{value}</p>
        <p className="text-xs text-[var(--brand-ink-muted)] mt-0.5">{label}</p>
      </div>
    </div>
  );
}

function MiniBarChart({ data, color = '#FD4DA1' }: { data: number[]; color?: string }) {
  const max = Math.max(...data, 1);
  return (
    <div className="flex items-end gap-1 h-16">
      {data.map((v, i) => (
        <div
          key={i}
          className="flex-1 rounded-t transition-all duration-500"
          style={{ height: `${(v / max) * 100}%`, background: i === data.length - 1 ? color : `${color}55` }}
        />
      ))}
    </div>
  );
}

export function AdminDashboard() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [revenueChart] = useState([4200, 5800, 3900, 7200, 6100, 8400, 9100, 7600, 10200, 8800, 11500, 13200]);
  const [ordersChart] = useState([12, 18, 9, 24, 19, 27, 31, 22, 35, 28, 40, 45]);

  useEffect(() => {
    fetch('/api/analytics/summary')
      .then(r => r.json())
      .then(d => { setAnalytics(d.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const stats = analytics ? [
    { label: "Today's Revenue",   value: `৳${(analytics.revenue.today || 0).toLocaleString()}`,  icon: '💰', color: '#FD4DA1', bg: '#FFF0F8', trend: 12 },
    { label: "Today's Orders",    value: analytics.orders.today ?? 0,                              icon: '📦', color: '#2E5C4E', bg: '#F0FDF4', trend: 8  },
    { label: 'Total Customers',   value: (analytics.customers.total || 0).toLocaleString(),        icon: '👥', color: '#2563EB', bg: '#EFF6FF', trend: 5  },
    { label: 'Avg. Order Value',  value: `৳${Math.round(analytics.avg_order_value || 0).toLocaleString()}`, icon: '📊', color: '#D97706', bg: '#FFFBEB', trend: -2 },
  ] : STAT_CARDS.map(c => ({ ...c, value: '—', trend: undefined }));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl">Dashboard</h1>
          <p className="text-sm text-[var(--brand-ink-muted)] mt-0.5">
            {new Date().toLocaleDateString('en-BD', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <div className="flex gap-2">
          <select className="input-base py-2 text-sm w-auto pr-8">
            <option>Last 30 days</option>
            <option>Last 7 days</option>
            <option>This month</option>
            <option>This year</option>
          </select>
          <button className="btn-primary py-2 px-4 text-sm rounded-xl">
            Export Report
          </button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {loading
          ? Array(4).fill(0).map((_, i) => <div key={i} className="card p-5 h-28 skeleton" />)
          : stats.map((s, i) => <StatCard key={i} {...s} />)
        }
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue chart */}
        <div className="card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold">Revenue Trend</h3>
              <p className="text-xs text-[var(--brand-ink-muted)]">Last 12 months</p>
            </div>
            <span className="text-2xl font-bold text-[var(--brand-primary)]">
              ৳{((analytics?.revenue.this_month) ?? 0).toLocaleString()}
            </span>
          </div>
          <MiniBarChart data={revenueChart} color="#FD4DA1" />
          <div className="flex justify-between text-[10px] text-[var(--brand-ink-faint)]">
            {['Jun','Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar','Apr','May'].map(m => (
              <span key={m}>{m}</span>
            ))}
          </div>
        </div>

        {/* Orders chart */}
        <div className="card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold">Order Volume</h3>
              <p className="text-xs text-[var(--brand-ink-muted)]">Last 12 months</p>
            </div>
            <span className="text-2xl font-bold text-[var(--brand-secondary)]">
              {((analytics?.orders.today) ?? 0)} today
            </span>
          </div>
          <MiniBarChart data={ordersChart} color="#2E5C4E" />
          <div className="flex justify-between text-[10px] text-[var(--brand-ink-faint)]">
            {['Jun','Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar','Apr','May'].map(m => (
              <span key={m}>{m}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Order status breakdown */}
        <div className="card p-6 space-y-4">
          <h3 className="font-semibold">Orders by Status</h3>
          {loading ? (
            <div className="space-y-3">{Array(4).fill(0).map((_,i) => <div key={i} className="skeleton h-8 rounded-lg" />)}</div>
          ) : (
            <div className="space-y-3">
              {[
                { label: 'Pending',    value: analytics?.orders.pending ?? 0,    color: '#F5B940' },
                { label: 'Processing', value: analytics?.orders.processing ?? 0, color: '#2563EB' },
                { label: 'Delivered',  value: analytics?.orders.delivered ?? 0,  color: '#16A34A' },
              ].map(item => {
                const total = (analytics?.orders.pending ?? 0) + (analytics?.orders.processing ?? 0) + (analytics?.orders.delivered ?? 0) || 1;
                const pct = Math.round((item.value / total) * 100);
                return (
                  <div key={item.label} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">{item.label}</span>
                      <span className="text-[var(--brand-ink-muted)]">{item.value} ({pct}%)</span>
                    </div>
                    <div className="h-2 bg-[var(--brand-border)] rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: item.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top products */}
        <div className="card p-6 space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Top Products</h3>
            <a href="/admin/products" className="text-xs text-[var(--brand-primary)] hover:underline">View all</a>
          </div>
          {loading ? (
            <div className="space-y-3">{Array(5).fill(0).map((_,i) => <div key={i} className="skeleton h-10 rounded-xl" />)}</div>
          ) : (
            <div className="space-y-2">
              {(analytics?.top_products ?? []).slice(0, 6).map((p, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl hover:bg-[var(--brand-border)] transition-colors">
                  <span className="w-6 text-sm font-bold text-[var(--brand-ink-faint)] flex-shrink-0">#{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{p.product.name_en}</p>
                    <p className="text-xs text-[var(--brand-ink-muted)]">{p.total_sold} sold</p>
                  </div>
                  <span className="text-sm font-bold text-[var(--brand-secondary)]">৳{p.revenue.toLocaleString()}</span>
                </div>
              ))}
              {(analytics?.top_products ?? []).length === 0 && (
                <p className="text-sm text-[var(--brand-ink-muted)] text-center py-6">No data yet</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Add Product',     href: '/admin/products/new',   icon: '➕' },
          { label: 'View Orders',     href: '/admin/orders',          icon: '📋' },
          { label: 'Update Inventory',href: '/admin/inventory',       icon: '📊' },
          { label: 'Manage Coupons',  href: '/admin/coupons',         icon: '🎟️' },
        ].map(a => (
          <a key={a.href} href={a.href} className="card p-4 flex items-center gap-3 hover:border-[var(--brand-primary)] hover:shadow-md transition-all group">
            <span className="text-2xl">{a.icon}</span>
            <span className="text-sm font-medium group-hover:text-[var(--brand-primary)] transition-colors">{a.label}</span>
          </a>
        ))}
      </div>
    </div>
  );
}
