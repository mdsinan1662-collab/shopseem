// src/app/admin/returns/page.tsx
'use client';

import React, { useState, useEffect } from 'react';

const STATUS_COLORS: Record<string, string> = {
  requested: 'bg-yellow-50 text-yellow-700',
  approved:  'bg-blue-50 text-blue-700',
  rejected:  'bg-red-50 text-red-700',
  picked_up: 'bg-purple-50 text-purple-700',
  refunded:  'bg-green-50 text-green-700',
};

export default function AdminReturnsPage() {
  const [returns,  setReturns]  = useState<any[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [filter,   setFilter]   = useState('requested');

  const fetchReturns = async () => {
    setLoading(true);
    const res  = await fetch(`/api/admin/returns?status=${filter}`);
    const data = await res.json();
    setReturns(data.data ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchReturns(); }, [filter]);

  const updateReturn = async (id: string, status: string, refund_amount?: number) => {
    await fetch(`/api/admin/returns/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, ...(refund_amount ? { refund_amount } : {}) }),
    });
    fetchReturns();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl">Returns & Refunds</h1>
        <p className="text-sm text-[var(--brand-ink-muted)]">Manage customer return requests</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {['requested','approved','rejected','picked_up','refunded'].map(s => (
          <button key={s} onClick={() => setFilter(s)}
            className={`px-4 py-2 rounded-xl text-xs font-medium border transition-all capitalize ${
              filter === s
                ? 'bg-[var(--brand-ink)] text-white border-[var(--brand-ink)]'
                : 'border-[var(--brand-border-dark)] text-[var(--brand-ink-muted)] hover:border-[var(--brand-ink)]'
            }`}>{s.replace('_', ' ')}</button>
        ))}
      </div>

      <div className="space-y-4">
        {loading ? (
          Array(4).fill(0).map((_, i) => <div key={i} className="card p-5 h-28 skeleton" />)
        ) : returns.length === 0 ? (
          <div className="card p-12 text-center">
            <p className="text-4xl mb-3">🔄</p>
            <p className="text-[var(--brand-ink-muted)]">No {filter} returns</p>
          </div>
        ) : (
          returns.map((ret: any) => (
            <div key={ret.id} className="card p-5 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-semibold text-sm">Return for Order: <span className="font-mono">{ret.order?.order_number}</span></p>
                  <p className="text-xs text-[var(--brand-ink-muted)] mt-0.5">
                    {ret.user?.full_name ?? 'Customer'} · {new Date(ret.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span className={`badge text-xs capitalize ${STATUS_COLORS[ret.status] ?? 'bg-gray-50 text-gray-700'}`}>
                  {ret.status.replace('_', ' ')}
                </span>
              </div>
              <div>
                <p className="text-xs font-medium text-[var(--brand-ink-muted)] mb-1">Reason:</p>
                <p className="text-sm">{ret.reason}</p>
                {ret.description && <p className="text-sm text-[var(--brand-ink-muted)] mt-1">{ret.description}</p>}
              </div>
              {ret.media_urls?.length > 0 && (
                <div className="flex gap-2">
                  {ret.media_urls.map((url: string, i: number) => (
                    <img key={i} src={url} alt="" className="w-14 h-14 rounded-lg object-cover border border-[var(--brand-border)]" />
                  ))}
                </div>
              )}
              {ret.status === 'requested' && (
                <div className="flex gap-2 pt-1">
                  <button onClick={() => updateReturn(ret.id, 'approved')}
                    className="btn-secondary text-xs py-2 px-4 rounded-xl text-green-700 border-green-200 hover:bg-green-50">
                    ✓ Approve
                  </button>
                  <button onClick={() => updateReturn(ret.id, 'rejected')}
                    className="btn-secondary text-xs py-2 px-4 rounded-xl text-[var(--brand-primary)] border-red-200 hover:bg-red-50">
                    ✗ Reject
                  </button>
                </div>
              )}
              {ret.status === 'picked_up' && (
                <div className="flex items-center gap-2">
                  <input type="number" id={`refund-${ret.id}`} placeholder="Refund amount ৳"
                    className="input-base py-2 text-sm w-40" />
                  <button onClick={() => {
                      const input = document.getElementById(`refund-${ret.id}`) as HTMLInputElement;
                      if (input?.value) updateReturn(ret.id, 'refunded', Number(input.value));
                    }}
                    className="btn-primary text-xs py-2.5 px-4 rounded-xl">
                    Issue Refund
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
