'use client';

import React, { useState, useEffect, useCallback } from 'react';
import type { Product } from '@/types';

type SortField = 'name_en' | 'base_price' | 'total_sold' | 'avg_rating' | 'created_at';

export function AdminProducts() {
  const [products,  setProducts]  = useState<Product[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [total,     setTotal]     = useState(0);
  const [page,      setPage]      = useState(1);
  const [search,    setSearch]    = useState('');
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortDir,   setSortDir]   = useState<'asc' | 'desc'>('desc');
  const [selected,  setSelected]  = useState<Set<string>>(new Set());
  const [showForm,  setShowForm]  = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);

  const perPage = 20;

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      per_page: String(perPage),
      page: String(page),
      sort: sortDir === 'desc' ? `-${sortField}` : sortField,
    });
    if (search) params.set('q', search);

    try {
      const res = await fetch(`/api/products?${params}`);
      const data = await res.json();
      setProducts(data.data ?? []);
      setTotal(data.total ?? 0);
    } finally {
      setLoading(false);
    }
  }, [page, search, sortField, sortDir]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    setSelected(prev => prev.size === products.length ? new Set() : new Set(products.map(p => p.id)));
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('desc'); }
  };

  const bulkAction = async (action: string) => {
    if (selected.size === 0) return;
    if (!confirm(`Apply "${action}" to ${selected.size} products?`)) return;
    const ids = [...selected];
    if (action === 'activate')   await fetch('/api/products/bulk', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids, updates: { is_active: true } }) });
    if (action === 'deactivate') await fetch('/api/products/bulk', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids, updates: { is_active: false } }) });
    if (action === 'delete')     await fetch('/api/products/bulk', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids }) });
    setSelected(new Set());
    fetchProducts();
  };

  const SortBtn = ({ field, label }: { field: SortField; label: string }) => (
    <button onClick={() => handleSort(field)} className="flex items-center gap-1 hover:text-[var(--brand-ink)] transition-colors">
      {label}
      {sortField === field && <span className="text-xs">{sortDir === 'desc' ? '↓' : '↑'}</span>}
    </button>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-4 justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl">Products</h1>
          <p className="text-sm text-[var(--brand-ink-muted)]">{total.toLocaleString()} total products</p>
        </div>
        <button onClick={() => { setEditProduct(null); setShowForm(true); }} className="btn-primary">
          + Add Product
        </button>
      </div>

      {/* Toolbar */}
      <div className="card p-4 flex flex-wrap gap-3 items-center">
        {/* Search */}
        <div className="relative flex-1 min-w-48">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--brand-ink-faint)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input type="text" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search products..." className="input-base pl-9 py-2.5 text-sm" />
        </div>

        {/* Bulk actions */}
        {selected.size > 0 && (
          <div className="flex items-center gap-2 bg-[var(--brand-border)] rounded-xl px-4 py-2">
            <span className="text-sm font-medium">{selected.size} selected</span>
            <select onChange={e => { if (e.target.value) { bulkAction(e.target.value); e.target.value = ''; } }}
              className="text-sm bg-transparent border-none outline-none cursor-pointer">
              <option value="">Bulk Actions</option>
              <option value="activate">Activate</option>
              <option value="deactivate">Deactivate</option>
              <option value="delete">Delete</option>
            </select>
          </div>
        )}

        <button onClick={fetchProducts} className="btn-secondary py-2.5 px-4 rounded-xl text-sm">
          ↻ Refresh
        </button>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--brand-border)] bg-[var(--brand-bg)] text-xs font-semibold text-[var(--brand-ink-muted)] uppercase tracking-wider">
                <th className="p-4 text-left w-10">
                  <input type="checkbox" checked={selected.size === products.length && products.length > 0}
                    onChange={toggleAll} className="accent-[var(--brand-primary)]" />
                </th>
                <th className="p-4 text-left">Product</th>
                <th className="p-4 text-left"><SortBtn field="base_price" label="Price" /></th>
                <th className="p-4 text-left">Stock</th>
                <th className="p-4 text-left"><SortBtn field="total_sold" label="Sold" /></th>
                <th className="p-4 text-left"><SortBtn field="avg_rating" label="Rating" /></th>
                <th className="p-4 text-left">Status</th>
                <th className="p-4 text-left"><SortBtn field="created_at" label="Added" /></th>
                <th className="p-4 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array(perPage).fill(0).map((_, i) => (
                  <tr key={i} className="border-b border-[var(--brand-border)]">
                    {Array(9).fill(0).map((_, j) => <td key={j} className="p-4"><div className="skeleton h-4 rounded" /></td>)}
                  </tr>
                ))
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-12 text-center text-[var(--brand-ink-muted)]">
                    <p className="text-4xl mb-3">📦</p>
                    <p>No products found</p>
                    <button onClick={() => { setSearch(''); setPage(1); }} className="btn-primary mt-4">Clear Search</button>
                  </td>
                </tr>
              ) : (
                products.map(product => {
                  const img = product.media?.find(m => m.is_primary && m.type === 'image')?.url ?? product.media?.[0]?.url;
                  const totalStock = product.variants?.reduce((s, v) => {
                    const inv = (v as any).inventory;
                    return s + (inv ? inv.quantity - inv.reserved : 0);
                  }, 0) ?? 0;

                  return (
                    <tr key={product.id}
                      className={`border-b border-[var(--brand-border)] hover:bg-[var(--brand-bg)] transition-colors ${
                        selected.has(product.id) ? 'bg-[var(--brand-primary-light)]' : ''
                      }`}
                    >
                      <td className="p-4">
                        <input type="checkbox" checked={selected.has(product.id)}
                          onChange={() => toggleSelect(product.id)} className="accent-[var(--brand-primary)]" />
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          {img ? (
                            <img src={img} alt={product.name_en} className="w-12 h-14 rounded-lg object-cover bg-[var(--brand-border)] flex-shrink-0" />
                          ) : (
                            <div className="w-12 h-14 rounded-lg bg-[var(--brand-border)] flex-shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-sm line-clamp-1">{product.name_en}</p>
                            <p className="text-xs text-[var(--brand-ink-faint)] font-mono">{product.sku_prefix ?? product.id.slice(0, 8)}</p>
                            {product.badges?.length > 0 && (
                              <div className="flex gap-1 mt-1">
                                {product.badges.slice(0, 2).map(b => (
                                  <span key={b} className={`badge text-[9px] py-0 badge-${b.replace('_', '-')}`}>
                                    {b.replace('_', ' ')}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <p className="font-semibold text-sm">৳{(product.dynamic_price ?? product.sale_price ?? product.base_price).toLocaleString()}</p>
                        {product.sale_price && product.sale_price < product.base_price && (
                          <p className="text-xs text-[var(--brand-ink-faint)] line-through">৳{product.base_price.toLocaleString()}</p>
                        )}
                      </td>
                      <td className="p-4">
                        <span className={`badge text-xs ${
                          totalStock <= 0 ? 'bg-red-50 text-red-700' :
                          totalStock <= 5 ? 'bg-orange-50 text-orange-700' :
                          'bg-green-50 text-green-700'
                        }`}>
                          {totalStock <= 0 ? 'Out of Stock' : `${totalStock} units`}
                        </span>
                      </td>
                      <td className="p-4 text-sm text-[var(--brand-ink-muted)]">{product.total_sold.toLocaleString()}</td>
                      <td className="p-4">
                        {product.review_count > 0 ? (
                          <div className="flex items-center gap-1">
                            <span className="star-filled text-sm">★</span>
                            <span className="text-sm">{product.avg_rating.toFixed(1)}</span>
                            <span className="text-xs text-[var(--brand-ink-faint)]">({product.review_count})</span>
                          </div>
                        ) : <span className="text-xs text-[var(--brand-ink-faint)]">No reviews</span>}
                      </td>
                      <td className="p-4">
                        <span className={`badge ${product.is_active ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-500'}`}>
                          {product.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="p-4 text-xs text-[var(--brand-ink-faint)]">
                        {new Date(product.created_at).toLocaleDateString()}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1">
                          <a href={`/products/${product.slug}`} target="_blank" rel="noopener noreferrer"
                            className="btn-ghost p-2 rounded-lg text-sm" title="View">👁️</a>
                          <button onClick={() => { setEditProduct(product); setShowForm(true); }}
                            className="btn-ghost p-2 rounded-lg text-sm" title="Edit">✏️</button>
                          <button onClick={async () => {
                              if (!confirm('Delete this product?')) return;
                              await fetch(`/api/products/${product.id}`, { method: 'DELETE' });
                              fetchProducts();
                            }}
                            className="btn-ghost p-2 rounded-lg text-sm text-[var(--brand-primary)]" title="Delete">🗑️</button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table footer */}
        {!loading && total > perPage && (
          <div className="p-4 border-t border-[var(--brand-border)] flex items-center justify-between">
            <p className="text-sm text-[var(--brand-ink-muted)]">
              Showing {((page - 1) * perPage) + 1}–{Math.min(page * perPage, total)} of {total}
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

      {/* Product form modal */}
      {showForm && (
        <ProductFormModal
          product={editProduct}
          onClose={() => { setShowForm(false); setEditProduct(null); }}
          onSave={() => { setShowForm(false); setEditProduct(null); fetchProducts(); }}
        />
      )}
    </div>
  );
}

// ─── Product Form Modal ────────────────────────────────────────────────────────
function ProductFormModal({ product, onClose, onSave }: {
  product: Product | null;
  onClose: () => void;
  onSave: () => void;
}) {
  const isEdit = !!product;
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name_en:      product?.name_en      ?? '',
    name_bn:      product?.name_bn      ?? '',
    description_en: product?.description_en ?? '',
    base_price:   product?.base_price   ?? '',
    sale_price:   product?.sale_price   ?? '',
    brand:        product?.brand        ?? '',
    material:     product?.material     ?? '',
    is_active:    product?.is_active    ?? true,
    is_featured:  product?.is_featured  ?? false,
    badges:       product?.badges       ?? [],
    tags:         product?.tags?.join(', ') ?? '',
  });

  const update = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...form,
        base_price: Number(form.base_price),
        sale_price: form.sale_price ? Number(form.sale_price) : null,
        tags: form.tags ? (form.tags as string).split(',').map((t: string) => t.trim()).filter(Boolean) : [],
      };
      const res = await fetch(isEdit ? `/api/products/${product!.id}` : '/api/products', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Save failed');
      onSave();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed inset-y-4 right-4 left-4 sm:left-auto sm:w-[600px] z-50 bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-slide-in-right">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--brand-border)]">
          <h2 className="font-semibold text-lg">{isEdit ? 'Edit Product' : 'Add New Product'}</h2>
          <button onClick={onClose} className="btn-ghost p-2 rounded-full">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Name (English) *</label>
              <input value={form.name_en} onChange={e => update('name_en', e.target.value)} className="input-base" placeholder="Product name" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Name (Bengali)</label>
              <input value={form.name_bn} onChange={e => update('name_bn', e.target.value)} className="input-base" placeholder="পণ্যের নাম" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Description</label>
            <textarea value={form.description_en} onChange={e => update('description_en', e.target.value)}
              className="input-base resize-none" rows={4} placeholder="Describe the product..." />
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Base Price (৳) *</label>
              <input type="number" value={form.base_price} onChange={e => update('base_price', e.target.value)} className="input-base" min="0" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Sale Price (৳)</label>
              <input type="number" value={form.sale_price} onChange={e => update('sale_price', e.target.value)} className="input-base" min="0" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Brand</label>
              <input value={form.brand} onChange={e => update('brand', e.target.value)} className="input-base" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Tags (comma-separated)</label>
            <input value={form.tags} onChange={e => update('tags', e.target.value)} className="input-base" placeholder="kurti, ethnic, cotton" />
          </div>

          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.is_active} onChange={e => update('is_active', e.target.checked)} className="accent-[var(--brand-primary)] w-4 h-4" />
              <span className="text-sm font-medium">Active (visible to customers)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.is_featured} onChange={e => update('is_featured', e.target.checked)} className="accent-[var(--brand-primary)] w-4 h-4" />
              <span className="text-sm font-medium">Featured on Homepage</span>
            </label>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[var(--brand-border)] flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1 rounded-2xl">Cancel</button>
          <button onClick={handleSave} disabled={saving || !form.name_en || !form.base_price} className="btn-primary flex-1 rounded-2xl disabled:opacity-50">
            {saving ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create Product')}
          </button>
        </div>
      </div>
    </>
  );
}
