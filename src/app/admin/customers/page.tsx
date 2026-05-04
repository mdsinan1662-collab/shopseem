'use client';

import React, { useState, useEffect } from 'react';

interface Customer {
  id: string;
  full_name: string | null;
  phone: string | null;
  preferred_lang: string;
  is_verified: boolean;
  created_at: string;
  email?: string;
  order_count?: number;
  total_spent?: number;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [page,      setPage]      = useState(1);
  const [total,     setTotal]     = useState(0);
  const perPage = 25;

  const fetchCustomers = async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), per_page: String(perPage) });
    if (search) params.set('q', search);
    const res  = await fetch(`/api/admin/customers?${params}`);
    const data = await res.json();
    setCustomers(data.data ?? []);
    setTotal(data.total ?? 0);
    setLoading(false);
  };

  useEffect(() => { fetchCustomers(); }, [page, search]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl">Customers</h1>
          <p className="text-sm text-[var(--brand-ink-muted)]">{total.toLocaleString()} registered customers</p>
        </div>
      </div>

      {/* Search */}
      <div className="card p-4">
        <input type="text" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search by name, email or phone..."
          className="input-base py-2.5 text-sm w-full max-w-md" />
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--brand-border)] bg-[var(--brand-bg)] text-xs font-semibold text-[var(--brand-ink-muted)] uppercase tracking-wider">
                <th className="p-4 text-left">Customer</th>
                <th className="p-4 text-left">Phone</th>
                <th className="p-4 text-left">Orders</th>
                <th className="p-4 text-left">Total Spent</th>
                <th className="p-4 text-left">Lang</th>
                <th className="p-4 text-left">Joined</th>
                <th className="p-4 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array(10).fill(0).map((_, i) => (
                  <tr key={i} className="border-b border-[var(--brand-border)]">
                    {Array(7).fill(0).map((_, j) => <td key={j} className="p-4"><div className="skeleton h-4 rounded" /></td>)}
                  </tr>
                ))
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-[var(--brand-ink-muted)]">
                    <p className="text-4xl mb-3">👥</p>
                    <p>No customers found</p>
                  </td>
                </tr>
              ) : (
                customers.map(c => (
                  <tr key={c.id} className="border-b border-[var(--brand-border)] hover:bg-[var(--brand-bg)] transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[var(--brand-primary)] to-[var(--brand-accent)] flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                          {(c.full_name ?? c.email ?? 'U')[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{c.full_name ?? 'Unknown'}</p>
                          <p className="text-xs text-[var(--brand-ink-faint)]">{c.email ?? c.id.slice(0, 12)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-[var(--brand-ink-muted)]">{c.phone ?? '—'}</td>
                    <td className="p-4 text-sm font-medium">{c.order_count ?? 0}</td>
                    <td className="p-4 text-sm font-bold text-[var(--brand-secondary)]">
                      {c.total_spent ? `৳${c.total_spent.toLocaleString()}` : '৳0'}
                    </td>
                    <td className="p-4">
                      <span className="badge bg-[var(--brand-border)] text-[var(--brand-ink-muted)] uppercase text-[10px]">
                        {c.preferred_lang}
                      </span>
                    </td>
                    <td className="p-4 text-xs text-[var(--brand-ink-faint)]">
                      {new Date(c.created_at).toLocaleDateString()}
                    </td>
                    <td className="p-4">
                      <span className={`badge text-xs ${c.is_verified ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-500'}`}>
                        {c.is_verified ? '✓ Verified' : 'Unverified'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {total > perPage && (
          <div className="p-4 border-t border-[var(--brand-border)] flex justify-between items-center">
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
