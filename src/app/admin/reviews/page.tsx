'use client';

import React, { useState, useEffect } from 'react';

interface ReviewItem {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  is_verified: boolean;
  is_approved: boolean;
  media_urls: string[];
  created_at: string;
  reviewer: { full_name: string | null; avatar_url: string | null } | null;
  product: { name_en: string; slug: string } | null;
}

export default function AdminReviewsPage() {
  const [reviews,  setReviews]  = useState<ReviewItem[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [filter,   setFilter]   = useState<'pending' | 'approved' | 'all'>('pending');

  const fetchReviews = async () => {
    setLoading(true);
    const params = new URLSearchParams({ filter });
    const res  = await fetch(`/api/admin/reviews?${params}`);
    const data = await res.json();
    setReviews(data.data ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchReviews(); }, [filter]);

  const updateReview = async (id: string, is_approved: boolean) => {
    await fetch(`/api/admin/reviews/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_approved }),
    });
    setReviews(prev => prev.filter(r => r.id !== id));
  };

  const deleteReview = async (id: string) => {
    if (!confirm('Delete this review?')) return;
    await fetch(`/api/admin/reviews/${id}`, { method: 'DELETE' });
    setReviews(prev => prev.filter(r => r.id !== id));
  };

  const pendingCount = reviews.filter(r => !r.is_approved).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl">Reviews</h1>
          <p className="text-sm text-[var(--brand-ink-muted)]">Moderate customer reviews</p>
        </div>
        {pendingCount > 0 && (
          <span className="badge bg-[var(--brand-primary-light)] text-[var(--brand-primary)] font-bold">
            {pendingCount} pending approval
          </span>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {(['pending', 'approved', 'all'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all capitalize ${
              filter === f
                ? 'bg-[var(--brand-ink)] text-white border-[var(--brand-ink)]'
                : 'border-[var(--brand-border-dark)] text-[var(--brand-ink-muted)] hover:border-[var(--brand-ink)]'
            }`}>
            {f === 'pending' ? '⏳ Pending' : f === 'approved' ? '✅ Approved' : '📋 All'}
          </button>
        ))}
      </div>

      {/* Reviews list */}
      <div className="space-y-4">
        {loading ? (
          Array(5).fill(0).map((_, i) => <div key={i} className="card p-5 h-32 skeleton" />)
        ) : reviews.length === 0 ? (
          <div className="card p-12 text-center">
            <p className="text-4xl mb-3">⭐</p>
            <p className="text-[var(--brand-ink-muted)]">No {filter} reviews</p>
          </div>
        ) : (
          reviews.map(review => (
            <div key={review.id} className="card p-5 space-y-3">
              {/* Header */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[var(--brand-primary)] to-[var(--brand-accent)] flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    {review.reviewer?.full_name?.[0]?.toUpperCase() ?? 'A'}
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{review.reviewer?.full_name ?? 'Anonymous'}</p>
                    <div className="flex items-center gap-2">
                      <div className="flex">
                        {[1,2,3,4,5].map(s => (
                          <svg key={s} viewBox="0 0 20 20" className={`w-3.5 h-3.5 ${s <= review.rating ? 'star-filled' : 'star-empty'}`} fill="currentColor">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                          </svg>
                        ))}
                      </div>
                      {review.is_verified && <span className="badge bg-green-50 text-green-700 text-[10px]">✓ Verified</span>}
                      <span className="text-xs text-[var(--brand-ink-faint)]">{new Date(review.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {!review.is_approved && (
                    <button onClick={() => updateReview(review.id, true)}
                      className="btn-secondary text-xs py-1.5 px-3 rounded-xl text-green-700 border-green-200 hover:bg-green-50">
                      ✓ Approve
                    </button>
                  )}
                  {review.is_approved && (
                    <button onClick={() => updateReview(review.id, false)}
                      className="btn-ghost text-xs py-1.5 px-3 rounded-xl">
                      Unpublish
                    </button>
                  )}
                  <button onClick={() => deleteReview(review.id)}
                    className="btn-ghost text-xs py-1.5 px-3 rounded-xl text-[var(--brand-primary)]">
                    🗑️
                  </button>
                </div>
              </div>

              {/* Product */}
              {review.product && (
                <a href={`/products/${review.product.slug}`} target="_blank"
                  className="text-xs text-[var(--brand-primary)] hover:underline">
                  📦 {review.product.name_en} ↗
                </a>
              )}

              {/* Content */}
              {review.title && <p className="font-semibold text-sm">{review.title}</p>}
              {review.body  && <p className="text-sm text-[var(--brand-ink-muted)] leading-relaxed">{review.body}</p>}
              {review.media_urls?.length > 0 && (
                <div className="flex gap-2">
                  {review.media_urls.map((url, i) => (
                    <img key={i} src={url} alt="" className="w-14 h-14 rounded-lg object-cover border border-[var(--brand-border)]" />
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
