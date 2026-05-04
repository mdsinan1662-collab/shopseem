'use client';

import React, { useState, useEffect, useCallback } from 'react';
import type { Order } from '@/types';

const STATUS_OPTIONS = ['pending','confirmed','packed','shipped','out_for_delivery','delivered','cancelled','returned'];
const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
  packed: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  shipped: 'bg-purple-50 text-purple-700 border-purple-200',
  out_for_delivery: 'bg-orange-50 text-orange-700 border-orange-200',
  delivered: 'bg-green-50 text-green-700 border-green-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
  returned: 'bg-gray-50 text-gray-700 border-gray-200',
};

function AdminOrdersPage() {
  const [orders, setOrders]           = useState<Order[]>([]);
  const [loading, setLoading]         = useState(true);
  const [total, setTotal]             = useState(0);
  const [page, setPage]               = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch]           = useState('');
  const [updatingId, setUpdatingId]   = useState<string | null>(null);
  const [expandedId, setExpandedId]   = useState<string | null>(null);
  const perPage = 20;

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), per_page: String(perPage) });
    if (statusFilter) params.set('status', statusFilter);
    if (search) params.set('q', search);

    const res  = await fetch(`/api/admin/orders?${params}`);
    const data = await res.json();
    setOrders(data.data ?? []);
    setTotal(data.total ?? 0);
    setLoading(false);
  }, [page, statusFilter, search]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const updateStatus = async (orderId: string, status: string, tracking?: string) => {
    setUpdatingId(orderId);
    try {
      const body: Record<string, string> = { status };
      if (tracking) body.tracking_number = tracking;
      await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: status as any } : o));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl">Orders</h1>
          <p className="text-sm text-[var(--brand-ink-muted)]">{total.toLocaleString()} total orders</p>
        </div>
        <button onClick={fetchOrders} className="btn-secondary py-2.5 px-4 rounded-xl text-sm">↻ Refresh</button>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3">
        <input type="text" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search order # or customer..." className="input-base py-2.5 text-sm flex-1 min-w-48" />

        <div className="flex flex-wrap gap-2">
          <button onClick={() => { setStatusFilter(''); setPage(1); }}
            className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all ${
              !statusFilter ? 'bg-[var(--brand-ink)] text-white border-[var(--brand-ink)]' : 'border-[var(--brand-border-dark)] text-[var(--brand-ink-muted)]'
            }`}>All</button>
          {STATUS_OPTIONS.map(s => (
            <button key={s} onClick={() => { setStatusFilter(s === statusFilter ? '' : s); setPage(1); }}
              className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all capitalize ${
                statusFilter === s ? 'bg-[var(--brand-ink)] text-white border-[var(--brand-ink)]' : 'border-[var(--brand-border-dark)] text-[var(--brand-ink-muted)] hover:border-[var(--brand-ink)]'
              }`}>{s.replace('_', ' ')}</button>
          ))}
        </div>
      </div>

      {/* Orders table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--brand-border)] bg-[var(--brand-bg)] text-xs font-semibold text-[var(--brand-ink-muted)] uppercase tracking-wider">
                <th className="p-4 text-left">Order</th>
                <th className="p-4 text-left">Customer</th>
                <th className="p-4 text-left">Items</th>
                <th className="p-4 text-left">Total</th>
                <th className="p-4 text-left">Payment</th>
                <th className="p-4 text-left">Status</th>
                <th className="p-4 text-left">Date</th>
                <th className="p-4 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array(10).fill(0).map((_, i) => (
                  <tr key={i} className="border-b border-[var(--brand-border)]">
                    {Array(8).fill(0).map((_, j) => <td key={j} className="p-4"><div className="skeleton h-4 rounded" /></td>)}
                  </tr>
                ))
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center">
                    <p className="text-4xl mb-3">📦</p>
                    <p className="text-[var(--brand-ink-muted)]">No orders found</p>
                  </td>
                </tr>
              ) : (
                orders.map(order => (
                  <React.Fragment key={order.id}>
                    <tr className="border-b border-[var(--brand-border)] hover:bg-[var(--brand-bg)] transition-colors">
                      <td className="p-4">
                        <button onClick={() => setExpandedId(expandedId === order.id ? null : order.id)}
                          className="font-mono font-bold text-sm hover:text-[var(--brand-primary)] transition-colors">
                          {order.order_number}
                        </button>
                        {order.is_cod && (
                          <span className="ml-2 badge bg-orange-50 text-orange-700 text-[10px]">COD</span>
                        )}
                      </td>
                      <td className="p-4">
                        <p className="text-sm font-medium">{order.shipping_address?.recipient_name ?? '—'}</p>
                        <p className="text-xs text-[var(--brand-ink-muted)]">{order.shipping_address?.phone}</p>
                        {order.guest_email && (
                          <p className="text-xs text-[var(--brand-ink-faint)]">{order.guest_email}</p>
                        )}
                      </td>
                      <td className="p-4 text-sm text-[var(--brand-ink-muted)]">
                        {(order.items as any[])?.length ?? 0} item(s)
                      </td>
                      <td className="p-4">
                        <p className="font-bold text-sm">৳{order.total_amount.toLocaleString()}</p>
                      </td>
                      <td className="p-4">
                        <span className={`badge text-xs border ${
                          order.payment_status === 'paid'    ? 'bg-green-50 text-green-700 border-green-200' :
                          order.payment_status === 'failed'  ? 'bg-red-50 text-red-700 border-red-200' :
                          'bg-yellow-50 text-yellow-700 border-yellow-200'
                        }`}>
                          {order.payment_status}
                        </span>
                      </td>
                      <td className="p-4">
                        <select
                          value={order.status}
                          onChange={e => updateStatus(order.id, e.target.value)}
                          disabled={updatingId === order.id}
                          className={`text-xs font-medium px-2.5 py-1.5 rounded-xl border cursor-pointer transition-all disabled:opacity-50 ${STATUS_COLORS[order.status] ?? 'bg-gray-50 text-gray-700'}`}
                        >
                          {STATUS_OPTIONS.map(s => (
                            <option key={s} value={s}>{s.replace('_', ' ')}</option>
                          ))}
                        </select>
                      </td>
                      <td className="p-4 text-xs text-[var(--brand-ink-faint)]">
                        {new Date(order.created_at).toLocaleDateString('en-BD', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1">
                          <a href={`/orders/${order.id}`} target="_blank" className="btn-ghost p-1.5 rounded-lg text-sm" title="View">👁️</a>
                          <a href={`/invoices/${order.id}`} target="_blank" className="btn-ghost p-1.5 rounded-lg text-sm" title="Invoice">📄</a>
                          {order.status === 'confirmed' && (
                            <button onClick={() => {
                              const tracking = prompt('Enter tracking number:');
                              if (tracking) updateStatus(order.id, 'shipped', tracking);
                            }} className="btn-ghost p-1.5 rounded-lg text-sm" title="Mark Shipped">🚚</button>
                          )}
                        </div>
                      </td>
                    </tr>

                    {/* Expanded order detail */}
                    {expandedId === order.id && (
                      <tr className="border-b border-[var(--brand-border)] bg-[var(--brand-bg)]">
                        <td colSpan={8} className="p-4">
                          <div className="grid sm:grid-cols-3 gap-6">
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-ink-muted)] mb-2">Shipping Address</p>
                              <p className="text-sm">{order.shipping_address?.recipient_name}</p>
                              <p className="text-sm text-[var(--brand-ink-muted)]">{order.shipping_address?.phone}</p>
                              <p className="text-sm text-[var(--brand-ink-muted)]">
                                {[order.shipping_address?.address_line1, order.shipping_address?.city, order.shipping_address?.district].filter(Boolean).join(', ')}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-ink-muted)] mb-2">Order Summary</p>
                              <div className="text-sm space-y-1">
                                <div className="flex justify-between"><span className="text-[var(--brand-ink-muted)]">Subtotal</span><span>৳{order.subtotal.toLocaleString()}</span></div>
                                {order.discount_amount > 0 && <div className="flex justify-between text-green-600"><span>Discount</span><span>-৳{order.discount_amount.toLocaleString()}</span></div>}
                                <div className="flex justify-between"><span className="text-[var(--brand-ink-muted)]">Shipping</span><span>{order.shipping_fee === 0 ? 'Free' : `৳${order.shipping_fee}`}</span></div>
                                <div className="flex justify-between font-bold border-t border-[var(--brand-border)] pt-1 mt-1"><span>Total</span><span>৳{order.total_amount.toLocaleString()}</span></div>
                              </div>
                            </div>
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-ink-muted)] mb-2">Tracking</p>
                              {order.tracking_number ? (
                                <div>
                                  <p className="font-mono text-sm font-bold">{order.tracking_number}</p>
                                  {order.tracking_url && <a href={order.tracking_url} target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--brand-primary)] hover:underline">Track package ↗</a>}
                                </div>
                              ) : (
                                <div className="flex gap-2">
                                  <input type="text" placeholder="Add tracking #" className="input-base py-2 text-sm flex-1" id={`tracking-${order.id}`} />
                                  <button
                                    onClick={() => {
                                      const input = document.getElementById(`tracking-${order.id}`) as HTMLInputElement;
                                      if (input?.value) updateStatus(order.id, 'shipped', input.value);
                                    }}
                                    className="btn-primary text-xs py-2 px-3 rounded-xl"
                                  >Add</button>
                                </div>
                              )}
                              {order.customer_note && (
                                <div className="mt-3 p-2 bg-amber-50 rounded-lg text-xs text-amber-800">
                                  📝 Note: {order.customer_note}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {total > perPage && (
          <div className="p-4 border-t border-[var(--brand-border)] flex items-center justify-between">
            <p className="text-sm text-[var(--brand-ink-muted)]">
              Showing {((page - 1) * perPage) + 1}–{Math.min(page * perPage, total)} of {total.toLocaleString()}
            </p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}
                className="btn-secondary py-2 px-4 rounded-xl text-sm disabled:opacity-40">← Prev</button>
              <button onClick={() => setPage(p => p + 1)} disabled={page * perPage >= total}
                className="btn-secondary py-2 px-4 rounded-xl text-sm disabled:opacity-40">Next →</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminOrdersPage;
