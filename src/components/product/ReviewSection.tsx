'use client';

import React, { useState, useEffect } from 'react';
import type { Review } from '@/types';

// ─── Star Rating Input ────────────────────────────────────────────────────────
export function StarRatingInput({
  value, onChange, size = 'md',
}: { value: number; onChange: (v: number) => void; size?: 'sm' | 'md' | 'lg' }) {
  const [hovered, setHovered] = useState(0);
  const sz = size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-9 h-9' : 'w-7 h-7';

  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map(star => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star > 1 ? 's' : ''}`}
          onClick={() => onChange(star)}
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          className={`transition-transform duration-100 ${(hovered || value) >= star ? 'scale-110' : 'scale-100'}`}
        >
          <svg viewBox="0 0 20 20" className={`${sz} transition-colors duration-100 ${
            (hovered || value) >= star ? 'star-filled' : 'star-empty'
          }`} fill="currentColor">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
          </svg>
        </button>
      ))}
    </div>
  );
}

// ─── Star Display ─────────────────────────────────────────────────────────────
export function StarDisplay({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' }) {
  const sz = size === 'md' ? 'w-5 h-5' : 'w-4 h-4';
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(star => (
        <svg key={star} viewBox="0 0 20 20"
          className={`${sz} ${star <= Math.round(rating) ? 'star-filled' : 'star-empty'}`}
          fill="currentColor">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
        </svg>
      ))}
    </div>
  );
}

// ─── Review Section ───────────────────────────────────────────────────────────
interface ReviewSectionProps {
  productId: string;
  avgRating: number;
  reviewCount: number;
  lang?: 'en' | 'bn';
}

export function ReviewSection({ productId, avgRating, reviewCount, lang = 'en' }: ReviewSectionProps) {
  const [reviews,      setReviews]      = useState<Review[]>([]);
  const [distribution, setDistribution] = useState<Array<{ rating: number; count: number }>>([]);
  const [loading,      setLoading]      = useState(true);
  const [page,         setPage]         = useState(1);
  const [total,        setTotal]        = useState(0);
  const [sort,         setSort]         = useState('newest');
  const [showForm,     setShowForm]     = useState(false);

  const t = (en: string, bn: string) => lang === 'bn' ? bn : en;

  useEffect(() => {
    setLoading(true);
    fetch(`/api/reviews?product_id=${productId}&page=${page}&sort=${sort}&per_page=5`)
      .then(r => r.json())
      .then(d => {
        setReviews(d.data ?? []);
        setTotal(d.total ?? 0);
        setDistribution(d.distribution ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [productId, page, sort]);

  const totalPages = Math.ceil(total / 5);

  return (
    <section id="reviews" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 border-t border-[var(--brand-border)]">
      <div className="grid lg:grid-cols-[320px_1fr] gap-10">

        {/* Summary sidebar */}
        <div className="space-y-5">
          <h2 className="font-display font-bold text-2xl">
            {t('Customer Reviews', 'গ্রাহক পর্যালোচনা')}
          </h2>

          {reviewCount > 0 ? (
            <>
              {/* Big rating */}
              <div className="flex items-end gap-4">
                <span className="font-display font-black text-6xl text-[var(--brand-ink)]">
                  {avgRating.toFixed(1)}
                </span>
                <div className="mb-2">
                  <StarDisplay rating={avgRating} size="md" />
                  <p className="text-sm text-[var(--brand-ink-muted)] mt-1">
                    {t(`Based on ${reviewCount} reviews`, `${reviewCount} টি পর্যালোচনার উপর ভিত্তি করে`)}
                  </p>
                </div>
              </div>

              {/* Rating bars */}
              <div className="space-y-2">
                {(distribution.length ? distribution : [5,4,3,2,1].map(r => ({ rating: r, count: 0 }))).map(({ rating, count }) => {
                  const pct = reviewCount > 0 ? Math.round((count / reviewCount) * 100) : 0;
                  return (
                    <div key={rating} className="flex items-center gap-3">
                      <div className="flex items-center gap-1 w-14 flex-shrink-0">
                        <span className="text-sm font-medium">{rating}</span>
                        <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 star-filled" fill="currentColor">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                        </svg>
                      </div>
                      <div className="flex-1 h-2 bg-[var(--brand-border)] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[var(--brand-accent)] rounded-full transition-all duration-700"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs text-[var(--brand-ink-muted)] w-8 text-right">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="text-center py-8">
              <div className="text-5xl mb-3">⭐</div>
              <p className="font-semibold">{t('No reviews yet', 'এখনো কোনো পর্যালোচনা নেই')}</p>
              <p className="text-sm text-[var(--brand-ink-muted)] mt-1">
                {t('Be the first to review this product', 'প্রথম পর্যালোচনা লিখুন')}
              </p>
            </div>
          )}

          <button
            onClick={() => setShowForm(!showForm)}
            className="btn-primary w-full rounded-2xl py-3.5"
          >
            {t('Write a Review', 'পর্যালোচনা লিখুন')}
          </button>

          {showForm && (
            <WriteReviewForm
              productId={productId}
              lang={lang}
              onSuccess={() => {
                setShowForm(false);
                setPage(1);
              }}
            />
          )}
        </div>

        {/* Reviews list */}
        <div className="space-y-5">
          {/* Sort bar */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-[var(--brand-ink-muted)]">
              {total} {t('reviews', 'পর্যালোচনা')}
            </p>
            <select
              value={sort}
              onChange={e => { setSort(e.target.value); setPage(1); }}
              className="input-base py-2 text-sm w-auto"
            >
              <option value="newest">{t('Newest First', 'নতুন আগে')}</option>
              <option value="helpful">{t('Most Helpful', 'সবচেয়ে সহায়ক')}</option>
              <option value="highest">{t('Highest Rated', 'সর্বোচ্চ রেটেড')}</option>
              <option value="lowest">{t('Lowest Rated', 'সর্বনিম্ন রেটেড')}</option>
            </select>
          </div>

          {loading ? (
            <div className="space-y-4">
              {Array(3).fill(0).map((_, i) => (
                <div key={i} className="card p-5 space-y-3">
                  <div className="flex gap-3">
                    <div className="skeleton w-10 h-10 rounded-full flex-shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="skeleton h-3 w-32 rounded" />
                      <div className="skeleton h-3 w-24 rounded" />
                    </div>
                  </div>
                  <div className="skeleton h-3 rounded" />
                  <div className="skeleton h-3 w-3/4 rounded" />
                </div>
              ))}
            </div>
          ) : reviews.length === 0 ? (
            <div className="text-center py-12 text-[var(--brand-ink-muted)]">
              <p>{t('No reviews yet. Be the first!', 'এখনো কোনো পর্যালোচনা নেই। প্রথম হন!')}</p>
            </div>
          ) : (
            reviews.map(review => (
              <ReviewCard key={review.id} review={review} lang={lang} />
            ))
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex gap-2 justify-center pt-4">
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}
                className="btn-secondary py-2 px-4 rounded-xl text-sm disabled:opacity-40">
                ← {t('Prev', 'আগের')}
              </button>
              <span className="flex items-center px-4 text-sm text-[var(--brand-ink-muted)]">
                {page} / {totalPages}
              </span>
              <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}
                className="btn-secondary py-2 px-4 rounded-xl text-sm disabled:opacity-40">
                {t('Next', 'পরের')} →
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ─── Single Review Card ────────────────────────────────────────────────────────
function ReviewCard({ review, lang }: { review: Review; lang: 'en' | 'bn' }) {
  const name    = (review.reviewer as any)?.full_name ?? 'Anonymous';
  const initial = name[0]?.toUpperCase() ?? 'A';
  const date    = new Date(review.created_at).toLocaleDateString(
    lang === 'bn' ? 'bn-BD' : 'en-BD',
    { year: 'numeric', month: 'short', day: 'numeric' }
  );

  return (
    <div className="card p-5 space-y-3">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[var(--brand-primary)] to-[var(--brand-accent)] flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
          {(review.reviewer as any)?.avatar_url ? (
            <img src={(review.reviewer as any).avatar_url} alt={name} className="w-full h-full rounded-full object-cover" />
          ) : initial}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-sm">{name}</span>
            {review.is_verified && (
              <span className="badge bg-green-50 text-green-700 text-[10px]">
                ✓ {lang === 'bn' ? 'যাচাইকৃত ক্রেতা' : 'Verified Buyer'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <StarDisplay rating={review.rating} />
            <span className="text-xs text-[var(--brand-ink-faint)]">{date}</span>
          </div>
        </div>
      </div>

      {/* Content */}
      {review.title && (
        <p className="font-semibold text-sm">{review.title}</p>
      )}
      {review.body && (
        <p className="text-sm text-[var(--brand-ink-muted)] leading-relaxed">{review.body}</p>
      )}

      {/* Photos */}
      {review.media_urls?.length > 0 && (
        <div className="flex gap-2 overflow-x-auto thin-scroll">
          {review.media_urls.map((url, i) => (
            <img key={i} src={url} alt={`Review photo ${i + 1}`}
              className="w-16 h-16 rounded-lg object-cover flex-shrink-0 border border-[var(--brand-border)] cursor-pointer hover:opacity-90 transition-opacity" />
          ))}
        </div>
      )}

      {/* Helpful */}
      <div className="flex items-center gap-3 pt-1 text-xs text-[var(--brand-ink-faint)]">
        <button className="flex items-center gap-1 hover:text-[var(--brand-ink)] transition-colors">
          👍 {lang === 'bn' ? 'সহায়ক' : 'Helpful'}
          {review.helpful_count > 0 && ` (${review.helpful_count})`}
        </button>
      </div>
    </div>
  );
}

// ─── Write Review Form ────────────────────────────────────────────────────────
function WriteReviewForm({
  productId, lang, onSuccess,
}: { productId: string; lang: 'en' | 'bn'; onSuccess: () => void }) {
  const [rating,    setRating]    = useState(0);
  const [title,     setTitle]     = useState('');
  const [body,      setBody]      = useState('');
  const [submitting,setSubmitting] = useState(false);
  const [error,     setError]     = useState('');
  const t = (en: string, bn: string) => lang === 'bn' ? bn : en;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) { setError(t('Please select a rating', 'রেটিং দিন')); return; }
    setSubmitting(true); setError('');
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: productId, rating, title: title || undefined, body: body || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to submit');
      onSuccess();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card p-5 space-y-4 border-2 border-[var(--brand-primary-light)]">
      <h4 className="font-semibold">{t('Your Review', 'আপনার পর্যালোচনা')}</h4>

      {error && <p className="text-sm text-[var(--brand-primary)]">⚠️ {error}</p>}

      <div className="space-y-1.5">
        <label className="text-sm font-medium">{t('Rating', 'রেটিং')} *</label>
        <StarRatingInput value={rating} onChange={setRating} size="lg" />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1.5">
          {t('Title', 'শিরোনাম')} <span className="text-[var(--brand-ink-faint)]">({t('optional', 'ঐচ্ছিক')})</span>
        </label>
        <input
          type="text" value={title} onChange={e => setTitle(e.target.value)}
          maxLength={100}
          className="input-base"
          placeholder={t('Summarize your experience', 'আপনার অভিজ্ঞতা সংক্ষেপে লিখুন')}
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1.5">
          {t('Review', 'পর্যালোচনা')} <span className="text-[var(--brand-ink-faint)]">({t('optional', 'ঐচ্ছিক')})</span>
        </label>
        <textarea
          value={body} onChange={e => setBody(e.target.value)}
          rows={4} maxLength={1000}
          className="input-base resize-none"
          placeholder={t('What did you like or dislike?', 'আপনার মতামত শেয়ার করুন...')}
        />
        <p className="text-right text-xs text-[var(--brand-ink-faint)] mt-1">{body.length}/1000</p>
      </div>

      <button type="submit" disabled={submitting || rating === 0} className="btn-primary w-full rounded-2xl disabled:opacity-50">
        {submitting ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
            {t('Submitting...', 'জমা দেওয়া হচ্ছে...')}
          </span>
        ) : t('Submit Review', 'পর্যালোচনা জমা দিন')}
      </button>

      <p className="text-xs text-center text-[var(--brand-ink-faint)]">
        {t('Reviews are moderated and appear after approval', 'পর্যালোচনা অনুমোদনের পরে প্রকাশিত হয়')}
      </p>
    </form>
  );
}
