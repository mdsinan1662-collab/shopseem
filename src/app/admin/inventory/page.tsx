'use client';

import React, { useState, useEffect, useCallback } from 'react';

interface InventoryItem {
  id: string;
  quantity: number;
  reserved: number;
  available: number;
  is_low_stock: boolean;
  is_out_of_stock: boolean;
  reorder_point: number;
  last_restocked: string | null;
  variant: {
    id: string;
    sku: string;
    size: string | null;
    color: string | null;
    product: { id: string; name_en: string; slug: string } | null;
  } | null;
}

export default function AdminInventoryPage() {
  const [items,      setItems]      = useState<InventoryItem[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [filter,     setFilter]     = useState<'all' | 'low' | 'out'>('all');
  const [search,     setSearch]     = useState('');
  const [editId,     setEditId]     = useState<string | null>(null);
  const [editQty,    setEditQty]    = useState('');
  const [editReason, setEditReason] = useState('manual_adjustment');
  const [saving,     setSaving]     = useState(false);

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filter === 'low') params.set('low_stock', 'true');
    const res  = await fetch(`/api/inventory?${params}`);
    const data = await res.json();
    setItems(data.data ?? []);
    setLoading(false);
  }, [filter]);

  useEffect(() => { fetchInventory(); }, [fetchInventory]);

  const filtered = items.filter(item => {
    if (filter === 'out' && !item.is_out_of_stock) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        item.variant?.product?.name_en?.toLowerCase().includes(q) ||
        item.variant?.sku?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleSave = async (variantId: string) => {
    if (!editQty) return;
    setSaving(true);
    await fetch('/api/inventory', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ variant_id: variantId, quantity: parseInt(editQty), reason: editReason }),
    });
    setSaving(false);
    setEditId(null);
    setEditQty('');
    fetchInventory();
  };

  const totalItems = items.length;
  const lowStockCount = items.filter(i => i.is_low_stock && !i.is_out_of_stock).length;
  const outOfStockCount = items.filter(i => i.is_out_of_stock).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl">Inventory</h1>
          <p className="text-sm text-[var(--brand-ink-muted)]">Manage stock levels across all variants</p>
        </div>
        <button onClick={fetchInventory} className="btn-secondary py-2.5 px-4 rounded-xl text-sm">↻ Refresh</button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Variants',  value: totalItems,      icon: '📦', color: 'text-blue-600',   bg: 'bg-blue-50'   },
          { label: 'Low Stock',       value: lowStockCount,   icon: '⚠️', color: 'text-orange-600', bg: 'bg-orange-50' },
          { label: 'Out of Stock',    value: outOfStockCount, icon: '🚫', color: 'text-red-600',    bg: 'bg-red-50'    },
        ].map(stat => (
          <div key={stat.label} className="card p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${stat.bg}`}>{stat.icon}</div>
            <div>
              <p className={`font-bold text-xl ${stat.color}`}>{stat.value}</p>
              <p className="text-xs text-[var(--brand-ink-muted)]">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3">
        <input type="text" value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search product or SKU..." className="input-base py-2.5 text-sm flex-1 min-w-48" />
        <div className="flex gap-2">
          {[
            { id: 'all', label: 'All',         icon: '📦' },
            { id: 'low', label: 'Low Stock',   icon: '⚠️' },
            { id: 'out', label: 'Out of Stock', icon: '🚫' },
          ].map(f => (
            <button key={f.id} onClick={() => setFilter(f.id as any)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium border transition-all ${
                filter === f.id
                  ? 'bg-[var(--brand-ink)] text-white border-[var(--brand-ink)]'
                  : 'border-[var(--brand-border-dark)] text-[var(--brand-ink-muted)] hover:border-[var(--brand-ink)]'
              }`}>
              <span>{f.icon}</span>{f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Inventory table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--brand-border)] bg-[var(--brand-bg)] text-xs font-semibold text-[var(--brand-ink-muted)] uppercase tracking-wider">
                <th className="p-4 text-left">Product / Variant</th>
                <th className="p-4 text-left">SKU</th>
                <th className="p-4 text-center">In Stock</th>
                <th className="p-4 text-center">Reserved</th>
                <th className="p-4 text-center">Available</th>
                <th className="p-4 text-center">Status</th>
                <th className="p-4 text-left">Last Restocked</th>
                <th className="p-4 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array(8).fill(0).map((_, i) => (
                  <tr key={i} className="border-b border-[var(--brand-border)]">
                    {Array(8).fill(0).map((_, j) => <td key={j} className="p-4"><div className="skeleton h-4 rounded" /></td>)}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center">
                    <p className="text-4xl mb-3">📦</p>
                    <p className="text-[var(--brand-ink-muted)]">No inventory items found</p>
                  </td>
                </tr>
              ) : (
                filtered.map(item => (
                  <tr key={item.id}
                    className={`border-b border-[var(--brand-border)] hover:bg-[var(--brand-bg)] transition-colors ${
                      item.is_out_of_stock ? 'bg-red-50/30' : item.is_low_stock ? 'bg-amber-50/30' : ''
                    }`}
                  >
                    {/* Product */}
                    <td className="p-4">
                      <a href={`/products/${item.variant?.product?.slug}`} target="_blank"
                        className="font-medium text-sm hover:text-[var(--brand-primary)] transition-colors line-clamp-1">
                        {item.variant?.product?.name_en ?? '—'}
                      </a>
                      <div className="flex items-center gap-2 mt-1">
                        {item.variant?.size && (
                          <span className="text-xs border border-[var(--brand-border)] px-1.5 py-0.5 rounded">
                            {item.variant.size}
                          </span>
                        )}
                        {item.variant?.color && (
                          <span className="text-xs text-[var(--brand-ink-muted)]">{item.variant.color}</span>
                        )}
                      </div>
                    </td>

                    {/* SKU */}
                    <td className="p-4">
                      <span className="font-mono text-xs text-[var(--brand-ink-muted)]">{item.variant?.sku ?? '—'}</span>
                    </td>

                    {/* Numbers */}
                    <td className="p-4 text-center font-bold">{item.quantity}</td>
                    <td className="p-4 text-center text-[var(--brand-ink-muted)]">{item.reserved}</td>
                    <td className="p-4 text-center">
                      <span className={`font-bold ${item.available <= 0 ? 'text-red-600' : item.available <= 5 ? 'text-orange-500' : 'text-green-600'}`}>
                        {item.available}
                      </span>
                    </td>

                    {/* Status badge */}
                    <td className="p-4 text-center">
                      <span className={`badge text-xs ${
                        item.is_out_of_stock ? 'bg-red-50 text-red-700' :
                        item.is_low_stock    ? 'bg-orange-50 text-orange-700' :
                                              'bg-green-50 text-green-700'
                      }`}>
                        {item.is_out_of_stock ? '🚫 Out of Stock' :
                         item.is_low_stock    ? '⚠️ Low Stock' :
                                               '✅ In Stock'}
                      </span>
                    </td>

                    {/* Last restocked */}
                    <td className="p-4 text-xs text-[var(--brand-ink-faint)]">
                      {item.last_restocked
                        ? new Date(item.last_restocked).toLocaleDateString()
                        : '—'}
                    </td>

                    {/* Actions */}
                    <td className="p-4">
                      {editId === item.variant?.id ? (
                        <div className="flex items-center gap-2">
                          <input type="number" value={editQty} onChange={e => setEditQty(e.target.value)}
                            className="input-base py-1.5 text-sm w-20" min="0" placeholder="Qty" autoFocus />
                          <select value={editReason} onChange={e => setEditReason(e.target.value)}
                            className="input-base py-1.5 text-xs w-32">
                            <option value="manual_adjustment">Manual Adj.</option>
                            <option value="restock">Restock</option>
                            <option value="damage">Damage</option>
                            <option value="return">Return</option>
                          </select>
                          <button onClick={() => handleSave(item.variant!.id)} disabled={saving}
                            className="btn-primary text-xs py-1.5 px-3 rounded-lg disabled:opacity-50">
                            {saving ? '...' : '✓'}
                          </button>
                          <button onClick={() => { setEditId(null); setEditQty(''); }}
                            className="btn-ghost text-xs py-1.5 px-2 rounded-lg">✕</button>
                        </div>
                      ) : (
                        <button
                          onClick={() => { setEditId(item.variant?.id ?? null); setEditQty(String(item.quantity)); }}
                          className="btn-secondary text-xs py-2 px-3 rounded-xl flex items-center gap-1.5"
                        >
                          ✏️ Update
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
