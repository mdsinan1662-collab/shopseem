'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

const RETURN_REASONS = [
  'Wrong size / Poor fit',
  'Wrong item received',
  'Damaged / Defective product',
  'Not as described',
  'Quality not as expected',
  'Changed my mind',
  'Other',
];

interface ReturnRequestFormProps {
  order: {
    id: string;
    order_number: string;
    items: Array<{
      id: string;
      product_name: string;
      quantity: number;
      image_url: string | null;
      variant_info: Record<string, string>;
    }>;
  };
}

export default function ReturnRequestForm({ order }: ReturnRequestFormProps) {
  const router = useRouter();
  const [reason,      setReason]      = useState('');
  const [description, setDescription] = useState('');
  const [selectedItems, setSelectedItems] = useState<Record<string, number>>({});
  const [submitting,  setSubmitting]  = useState(false);
  const [error,       setError]       = useState('');

  const toggleItem = (id: string, maxQty: number) => {
    setSelectedItems(prev => {
      if (prev[id]) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return { ...prev, [id]: 1 };
    });
  };

  const updateQty = (id: string, qty: number) => {
    setSelectedItems(prev => ({ ...prev, [id]: qty }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason) { setError('Please select a reason'); return; }
    if (Object.keys(selectedItems).length === 0) { setError('Please select at least one item to return'); return; }

    setSubmitting(true); setError('');
    try {
      const res = await fetch('/api/returns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_id:    order.id,
          reason,
          description: description || undefined,
          items: Object.entries(selectedItems).map(([order_item_id, quantity]) => ({
            order_item_id,
            quantity,
            reason,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Submission failed');
      router.push('/account?tab=returns&submitted=true');
    } catch (err: any) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Order info */}
      <div className="card p-4 bg-[var(--brand-border)]">
        <p className="text-sm font-semibold">Order: <span className="font-mono">{order.order_number}</span></p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">⚠️ {error}</div>
      )}

      {/* Select items */}
      <div className="space-y-3">
        <h3 className="font-semibold">Select items to return *</h3>
        {order.items.map(item => (
          <div key={item.id}
            onClick={() => toggleItem(item.id, item.quantity)}
            className={`card p-4 cursor-pointer transition-all flex items-center gap-4 ${
              selectedItems[item.id] ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-light)]' : 'hover:border-[var(--brand-border-dark)]'
            }`}
          >
            <input type="checkbox" readOnly checked={!!selectedItems[item.id]} className="accent-[var(--brand-primary)] w-4 h-4 flex-shrink-0" />
            {item.image_url && (
              <img src={item.image_url} alt={item.product_name} className="w-14 h-16 rounded-lg object-cover flex-shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm line-clamp-1">{item.product_name}</p>
              {(item.variant_info?.size || item.variant_info?.color) && (
                <p className="text-xs text-[var(--brand-ink-muted)]">
                  {[item.variant_info.color, item.variant_info.size].filter(Boolean).join(' / ')}
                </p>
              )}
              <p className="text-xs text-[var(--brand-ink-muted)]">Ordered: {item.quantity}</p>
            </div>
            {selectedItems[item.id] && (
              <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                <label className="text-xs font-medium">Return qty:</label>
                <select
                  value={selectedItems[item.id]}
                  onChange={e => updateQty(item.id, parseInt(e.target.value))}
                  className="input-base py-1.5 text-sm w-16"
                >
                  {Array.from({ length: item.quantity }, (_, i) => i + 1).map(n => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Reason */}
      <div className="space-y-2">
        <label className="block font-semibold">Reason for return *</label>
        <div className="grid sm:grid-cols-2 gap-2">
          {RETURN_REASONS.map(r => (
            <label key={r} className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition-all ${
              reason === r ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-light)]' : 'border-[var(--brand-border)] hover:border-[var(--brand-border-dark)]'
            }`}>
              <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)}
                className="accent-[var(--brand-primary)]" />
              <span className="text-sm">{r}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="block font-semibold mb-2">
          Additional details <span className="text-[var(--brand-ink-faint)] font-normal">(optional)</span>
        </label>
        <textarea value={description} onChange={e => setDescription(e.target.value)}
          rows={3} maxLength={500}
          className="input-base resize-none"
          placeholder="Please describe the issue in more detail..." />
      </div>

      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-800">
        📋 Returns are accepted within 30 days of delivery. Items must be unused and in original packaging.
      </div>

      <button type="submit" disabled={submitting} className="btn-primary w-full py-4 rounded-2xl text-base disabled:opacity-50">
        {submitting ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
            Submitting...
          </span>
        ) : 'Submit Return Request'}
      </button>
    </form>
  );
}
