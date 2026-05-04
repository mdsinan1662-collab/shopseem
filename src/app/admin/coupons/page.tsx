'use client';

import React, { useState, useEffect } from 'react';
import type { Coupon } from '@/types';

export default function AdminCouponsPage() {
  const [coupons,  setCoupons]  = useState<Coupon[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing,  setEditing]  = useState<Coupon | null>(null);

  const fetchCoupons = async () => {
    setLoading(true);
    const res  = await fetch('/api/admin/coupons');
    const data = await res.json();
    setCoupons(data.data ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchCoupons(); }, []);

  const toggleActive = async (id: string, is_active: boolean) => {
    await fetch(`/api/admin/coupons/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: !is_active }),
    });
    fetchCoupons();
  };

  const deleteCoupon = async (id: string) => {
    if (!confirm('Delete this coupon?')) return;
    await fetch(`/api/admin/coupons/${id}`, { method: 'DELETE' });
    fetchCoupons();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl">Coupons</h1>
          <p className="text-sm text-[var(--brand-ink-muted)]">Manage discount codes and promotions</p>
        </div>
        <button onClick={() => { setEditing(null); setShowForm(true); }} className="btn-primary">
          + Create Coupon
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Coupons',  value: coupons.length,                            icon: '🎟️' },
          { label: 'Active',         value: coupons.filter(c => c.is_active).length,   icon: '✅' },
          { label: 'Total Uses',     value: coupons.reduce((s, c) => s + c.used_count, 0), icon: '📊' },
        ].map(s => (
          <div key={s.label} className="card p-4 flex items-center gap-3">
            <span className="text-2xl">{s.icon}</span>
            <div>
              <p className="font-bold text-xl">{s.value}</p>
              <p className="text-xs text-[var(--brand-ink-muted)]">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--brand-border)] bg-[var(--brand-bg)] text-xs font-semibold text-[var(--brand-ink-muted)] uppercase tracking-wider">
                <th className="p-4 text-left">Code</th>
                <th className="p-4 text-left">Type / Value</th>
                <th className="p-4 text-left">Min Order</th>
                <th className="p-4 text-left">Usage</th>
                <th className="p-4 text-left">Expires</th>
                <th className="p-4 text-left">Status</th>
                <th className="p-4 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array(5).fill(0).map((_, i) => (
                  <tr key={i} className="border-b border-[var(--brand-border)]">
                    {Array(7).fill(0).map((_, j) => <td key={j} className="p-4"><div className="skeleton h-4 rounded" /></td>)}
                  </tr>
                ))
              ) : coupons.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-[var(--brand-ink-muted)]">
                    <p className="text-4xl mb-3">🎟️</p>
                    <p>No coupons yet. Create your first one!</p>
                  </td>
                </tr>
              ) : (
                coupons.map(coupon => {
                  const isExpired = coupon.expires_at && new Date(coupon.expires_at) < new Date();
                  const usagePct  = coupon.usage_limit
                    ? Math.round((coupon.used_count / coupon.usage_limit) * 100)
                    : null;

                  return (
                    <tr key={coupon.id} className="border-b border-[var(--brand-border)] hover:bg-[var(--brand-bg)] transition-colors">
                      <td className="p-4">
                        <span className="font-mono font-bold text-sm bg-[var(--brand-border)] px-2 py-1 rounded-lg">
                          {coupon.code}
                        </span>
                        {coupon.description && (
                          <p className="text-xs text-[var(--brand-ink-muted)] mt-1">{coupon.description}</p>
                        )}
                      </td>
                      <td className="p-4">
                        <span className="badge badge-sale capitalize">
                          {coupon.type.replace('_', ' ')}
                        </span>
                        <p className="text-sm font-bold mt-1">
                          {coupon.type === 'percentage'
                            ? `${coupon.value}% off`
                            : coupon.type === 'fixed'
                            ? `৳${coupon.value} off`
                            : coupon.type === 'free_shipping'
                            ? 'Free Shipping'
                            : `Buy X Get ${coupon.value}`}
                        </p>
                        {coupon.max_discount_cap && (
                          <p className="text-xs text-[var(--brand-ink-faint)]">Cap: ৳{coupon.max_discount_cap}</p>
                        )}
                      </td>
                      <td className="p-4 text-sm">
                        {coupon.min_order_amount > 0 ? `৳${coupon.min_order_amount.toLocaleString()}` : '—'}
                      </td>
                      <td className="p-4">
                        <div className="space-y-1">
                          <p className="text-sm">
                            {coupon.used_count}
                            {coupon.usage_limit && ` / ${coupon.usage_limit}`}
                          </p>
                          {usagePct !== null && (
                            <div className="h-1.5 bg-[var(--brand-border)] rounded-full w-24">
                              <div className="h-full rounded-full bg-[var(--brand-primary)] transition-all"
                                style={{ width: `${Math.min(usagePct, 100)}%` }} />
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-4 text-sm text-[var(--brand-ink-muted)]">
                        {coupon.expires_at
                          ? <span className={isExpired ? 'text-[var(--brand-primary)]' : ''}>
                              {isExpired ? '⚠️ ' : ''}
                              {new Date(coupon.expires_at).toLocaleDateString()}
                            </span>
                          : <span className="text-[var(--brand-ink-faint)]">Never</span>}
                      </td>
                      <td className="p-4">
                        <button onClick={() => toggleActive(coupon.id, coupon.is_active)}
                          className={`badge cursor-pointer hover:opacity-80 transition-opacity ${
                            coupon.is_active && !isExpired ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-500'
                          }`}>
                          {coupon.is_active && !isExpired ? '✅ Active' : '⏸ Inactive'}
                        </button>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1">
                          <button onClick={() => { setEditing(coupon); setShowForm(true); }}
                            className="btn-ghost p-1.5 rounded-lg text-sm" title="Edit">✏️</button>
                          <button onClick={() => deleteCoupon(coupon.id)}
                            className="btn-ghost p-1.5 rounded-lg text-sm text-[var(--brand-primary)]" title="Delete">🗑️</button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Coupon form modal */}
      {showForm && (
        <CouponFormModal
          coupon={editing}
          onClose={() => { setShowForm(false); setEditing(null); }}
          onSave={() => { setShowForm(false); setEditing(null); fetchCoupons(); }}
        />
      )}
    </div>
  );
}

function CouponFormModal({ coupon, onClose, onSave }: {
  coupon: Coupon | null; onClose: () => void; onSave: () => void;
}) {
  const isEdit = !!coupon;
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    code:              coupon?.code              ?? '',
    description:       coupon?.description       ?? '',
    type:              coupon?.type              ?? 'percentage',
    value:             coupon?.value             ?? '',
    min_order_amount:  coupon?.min_order_amount  ?? '',
    max_discount_cap:  coupon?.max_discount_cap  ?? '',
    usage_limit:       coupon?.usage_limit       ?? '',
    per_user_limit:    coupon?.per_user_limit     ?? 1,
    is_active:         coupon?.is_active         ?? true,
    expires_at:        coupon?.expires_at ? coupon.expires_at.slice(0, 16) : '',
  });

  const update = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async () => {
    if (!form.code || !form.value) return;
    setSaving(true);
    const payload = {
      ...form,
      code: form.code.toUpperCase().trim(),
      value: Number(form.value),
      min_order_amount:  form.min_order_amount  ? Number(form.min_order_amount)  : 0,
      max_discount_cap:  form.max_discount_cap  ? Number(form.max_discount_cap)  : null,
      usage_limit:       form.usage_limit       ? Number(form.usage_limit)       : null,
      per_user_limit:    form.per_user_limit     ? Number(form.per_user_limit)    : null,
      expires_at:        form.expires_at         ? new Date(form.expires_at).toISOString() : null,
    };
    await fetch(isEdit ? `/api/admin/coupons/${coupon!.id}` : '/api/admin/coupons', {
      method: isEdit ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    onSave();
  };

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed inset-y-4 right-4 left-4 sm:left-auto sm:w-[480px] z-50 bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-slide-in-right">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--brand-border)]">
          <h2 className="font-semibold text-lg">{isEdit ? 'Edit Coupon' : 'Create Coupon'}</h2>
          <button onClick={onClose} className="btn-ghost p-2 rounded-full">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Code *</label>
              <input value={form.code} onChange={e => update('code', e.target.value.toUpperCase())}
                className="input-base uppercase font-mono" placeholder="SAVE20" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Type *</label>
              <select value={form.type} onChange={e => update('type', e.target.value)} className="input-base">
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (৳)</option>
                <option value="free_shipping">Free Shipping</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">Description</label>
            <input value={form.description} onChange={e => update('description', e.target.value)}
              className="input-base" placeholder="Brief description" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Value *</label>
              <input type="number" value={form.value} onChange={e => update('value', e.target.value)}
                className="input-base" min="0" placeholder={form.type === 'percentage' ? '10 (%)' : '100 (৳)'} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Min Order (৳)</label>
              <input type="number" value={form.min_order_amount} onChange={e => update('min_order_amount', e.target.value)}
                className="input-base" min="0" placeholder="0" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Usage Limit</label>
              <input type="number" value={form.usage_limit} onChange={e => update('usage_limit', e.target.value)}
                className="input-base" min="1" placeholder="Unlimited" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Per User Limit</label>
              <input type="number" value={form.per_user_limit} onChange={e => update('per_user_limit', e.target.value)}
                className="input-base" min="1" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">Expiry Date</label>
            <input type="datetime-local" value={form.expires_at} onChange={e => update('expires_at', e.target.value)}
              className="input-base" />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.is_active} onChange={e => update('is_active', e.target.checked)}
              className="accent-[var(--brand-primary)] w-4 h-4" />
            <span className="text-sm font-medium">Active</span>
          </label>
        </div>
        <div className="px-6 py-4 border-t border-[var(--brand-border)] flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1 rounded-2xl">Cancel</button>
          <button onClick={handleSave} disabled={saving || !form.code || !form.value}
            className="btn-primary flex-1 rounded-2xl disabled:opacity-50">
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Coupon'}
          </button>
        </div>
      </div>
    </>
  );
}
