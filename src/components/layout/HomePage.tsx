'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ProductCard, ProductCardSkeleton } from '@/components/product/ProductCard';
import type { Product, Category, FlashSale } from '@/types';

// ─── Hero Section ─────────────────────────────────────────────────────────────
function HeroSection({ lang }: { lang: 'en' | 'bn' }) {
  const [slide, setSlide] = useState(0);
  const slides = [
    { headline: 'Eid Collection 2025', headlineBn: 'ঈদ কালেকশন ২০২৫', sub: 'Up to 40% off on premium ethnic wear', subBn: 'প্রিমিয়াম পোশাকে ৪০% পর্যন্ত ছাড়', cta: 'Shop Eid Collection', ctaBn: 'ঈদ কালেকশন দেখুন', href: '/products?tag=eid', bg: 'from-rose-50 to-amber-50', accent: '#FD4DA1' },
    { headline: 'Summer Essentials', headlineBn: 'গ্রীষ্মের পোশাক', sub: 'Light, breathable fabrics for Bangladesh heat', subBn: 'বাংলাদেশের গরমে আরামদায়ক পোশাক', cta: 'Explore Now', ctaBn: 'এখনই দেখুন', href: '/products?category=summer', bg: 'from-sky-50 to-teal-50', accent: '#2E5C4E' },
    { headline: 'New Arrivals Weekly', headlineBn: 'প্রতি সপ্তাহে নতুন পণ্য', sub: 'Be the first to discover trending styles', subBn: 'ট্রেন্ডিং স্টাইল সবার আগে দেখুন', cta: 'See What\'s New', ctaBn: 'নতুন পণ্য দেখুন', href: '/products?badge=new_arrival', bg: 'from-violet-50 to-pink-50', accent: '#7C3AED' },
  ];

  useEffect(() => {
    const t = setInterval(() => setSlide(s => (s + 1) % slides.length), 5000);
    return () => clearInterval(t);
  }, [slides.length]);

  const s = slides[slide];

  return (
    <section className={`relative overflow-hidden bg-gradient-to-br ${s.bg} transition-all duration-700`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 lg:py-32">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6 animate-fade-in-up">
            <div className="inline-flex items-center gap-2 bg-white/80 backdrop-blur px-4 py-1.5 rounded-full text-xs font-semibold" style={{ color: s.accent }}>
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: s.accent }} />
              {lang === 'bn' ? 'নতুন কালেকশন' : 'New Collection'}
            </div>
            <h1 className="font-display font-black text-4xl sm:text-5xl lg:text-6xl leading-[1.1] text-[var(--brand-ink)]">
              {lang === 'bn' ? s.headlineBn : s.headline}
            </h1>
            <p className="text-lg text-[var(--brand-ink-muted)] max-w-md">
              {lang === 'bn' ? s.subBn : s.sub}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href={s.href} className="btn-primary text-base px-8 py-4 rounded-2xl">
                {lang === 'bn' ? s.ctaBn : s.cta}
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
              <Link href="/products" className="btn-secondary text-base px-8 py-4 rounded-2xl">
                {lang === 'bn' ? 'সব পণ্য' : 'Browse All'}
              </Link>
            </div>
            {/* Stats */}
            <div className="flex gap-8 pt-4">
              {[
                { value: '50k+', label: lang === 'bn' ? 'সন্তুষ্ট গ্রাহক' : 'Happy Customers' },
                { value: '2k+',  label: lang === 'bn' ? 'পণ্য' : 'Products' },
                { value: '64',   label: lang === 'bn' ? 'জেলায় ডেলিভারি' : 'Districts' },
              ].map((stat, i) => (
                <div key={i}>
                  <p className="font-display font-bold text-2xl" style={{ color: s.accent }}>{stat.value}</p>
                  <p className="text-xs text-[var(--brand-ink-muted)]">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Hero visual */}
          <div className="hidden lg:flex justify-center">
            <div className="relative w-[420px] h-[520px]">
              <div className="absolute inset-0 rounded-3xl overflow-hidden bg-white/50 backdrop-blur">
                <div className="w-full h-full bg-gradient-to-br from-white/20 to-transparent flex items-center justify-center">
                  <div className="text-center space-y-4 p-8">
                    <div className="text-8xl">{['👗', '👕', '🌟'][slide]}</div>
                    <p className="font-display font-bold text-2xl text-[var(--brand-ink)]">
                      {lang === 'bn' ? s.headlineBn : s.headline}
                    </p>
                  </div>
                </div>
              </div>
              {/* Floating badges */}
              <div className="absolute -top-4 -right-4 bg-white rounded-2xl shadow-lg px-4 py-3">
                <p className="text-xs text-[var(--brand-ink-muted)]">Today's Bestseller</p>
                <p className="font-bold text-sm">Eid Kurti Set</p>
                <p className="text-[var(--brand-primary)] font-bold">৳1,299</p>
              </div>
              <div className="absolute -bottom-4 -left-4 bg-white rounded-2xl shadow-lg px-4 py-3 flex items-center gap-2">
                <span className="text-2xl">⚡</span>
                <div>
                  <p className="text-xs text-[var(--brand-ink-muted)]">Flash Sale</p>
                  <p className="font-bold text-sm text-[var(--brand-primary)]">40% OFF</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Slide dots */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2">
        {slides.map((_, i) => (
          <button key={i} onClick={() => setSlide(i)}
            className={`h-1.5 rounded-full transition-all duration-300 ${i === slide ? 'w-8 bg-[var(--brand-primary)]' : 'w-1.5 bg-[var(--brand-border-dark)]'}`}
          />
        ))}
      </div>
    </section>
  );
}

// ─── Trust Bar ─────────────────────────────────────────────────────────────────
function TrustBar({ lang }: { lang: 'en' | 'bn' }) {
  const items = [
    { icon: '🚚', label: lang === 'bn' ? 'সারাদেশে ডেলিভারি' : 'Nationwide Delivery' },
    { icon: '🔄', label: lang === 'bn' ? '৩০ দিনের রিটার্ন' : '30-Day Free Returns' },
    { icon: '🔒', label: lang === 'bn' ? 'নিরাপদ পেমেন্ট' : 'Secure Payments' },
    { icon: '📱', label: lang === 'bn' ? 'বাংলায় সাপোর্ট' : '24/7 Support' },
  ];
  return (
    <div className="border-y border-[var(--brand-border)] bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-[var(--brand-border)]">
          {items.map((item, i) => (
            <div key={i} className="flex items-center justify-center gap-3 py-4 px-4">
              <span className="text-2xl">{item.icon}</span>
              <span className="text-sm font-medium text-[var(--brand-ink-muted)]">{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Category Grid ─────────────────────────────────────────────────────────────
function CategoryGrid({ lang }: { lang: 'en' | 'bn' }) {
  const cats = [
    { name: 'Women', nameBn: 'মহিলা', slug: 'women', emoji: '👗', color: 'from-pink-100 to-rose-50', count: '500+ styles' },
    { name: 'Men',   nameBn: 'পুরুষ', slug: 'men',   emoji: '👔', color: 'from-blue-100 to-sky-50',  count: '300+ styles' },
    { name: 'Kids',  nameBn: 'শিশু',  slug: 'kids',  emoji: '🧒', color: 'from-yellow-100 to-amber-50', count: '200+ styles' },
    { name: 'Ethnic Wear', nameBn: 'ঐতিহ্যবাহী', slug: 'ethnic', emoji: '🎋', color: 'from-green-100 to-teal-50', count: '400+ styles' },
    { name: 'Western', nameBn: 'ওয়েস্টার্ন', slug: 'western', emoji: '👖', color: 'from-purple-100 to-violet-50', count: '250+ styles' },
    { name: 'Sale',  nameBn: 'ছাড়',  slug: 'sale',  emoji: '🏷️', color: 'from-red-100 to-rose-50',    count: 'Up to 60% off', special: true },
  ];
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
      <div className="flex items-center justify-between mb-8">
        <h2 className="font-display font-bold text-2xl sm:text-3xl">
          {lang === 'bn' ? 'ক্যাটাগরি অনুযায়ী কেনাকাটা করুন' : 'Shop by Category'}
        </h2>
        <Link href="/products" className="text-sm text-[var(--brand-primary)] hover:underline font-medium flex items-center gap-1">
          {lang === 'bn' ? 'সব দেখুন' : 'View All'} →
        </Link>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {cats.map(cat => (
          <Link key={cat.slug} href={`/products?category=${cat.slug}`}
            className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br ${cat.color} p-5 text-center hover:shadow-lg transition-all duration-300 hover:-translate-y-1 ${cat.special ? 'ring-2 ring-[var(--brand-primary)]' : ''}`}
          >
            <div className="text-4xl mb-2 group-hover:scale-110 transition-transform duration-300">{cat.emoji}</div>
            <p className="font-bold text-sm text-[var(--brand-ink)]">{lang === 'bn' ? cat.nameBn : cat.name}</p>
            <p className="text-[10px] text-[var(--brand-ink-muted)] mt-0.5">{cat.count}</p>
            {cat.special && (
              <div className="absolute top-2 right-2 bg-[var(--brand-primary)] text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">HOT</div>
            )}
          </Link>
        ))}
      </div>
    </section>
  );
}

// ─── Flash Sale Banner ─────────────────────────────────────────────────────────
function FlashSaleBanner({ lang }: { lang: 'en' | 'bn' }) {
  const [timeLeft, setTimeLeft] = useState({ h: 4, m: 23, s: 45 });

  useEffect(() => {
    const t = setInterval(() => {
      setTimeLeft(prev => {
        let { h, m, s } = prev;
        s--;
        if (s < 0) { s = 59; m--; }
        if (m < 0) { m = 59; h--; }
        if (h < 0) { h = 23; m = 59; s = 59; }
        return { h, m, s };
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <div className="rounded-3xl overflow-hidden bg-gradient-to-r from-[var(--brand-ink)] via-[#2a1a1a] to-[var(--brand-ink)] relative">
        {/* Pattern */}
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: `repeating-linear-gradient(45deg, #fff 0, #fff 1px, transparent 0, transparent 50%)`,
          backgroundSize: '20px 20px',
        }} />
        <div className="relative flex flex-col sm:flex-row items-center justify-between gap-6 px-8 py-8">
          <div className="text-center sm:text-left">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl animate-pulse">⚡</span>
              <span className="text-[var(--brand-accent)] font-bold text-sm uppercase tracking-widest">
                {lang === 'bn' ? 'ফ্ল্যাশ সেল' : 'Flash Sale'}
              </span>
            </div>
            <h2 className="font-display font-black text-3xl sm:text-4xl text-white">
              {lang === 'bn' ? 'আজকের বিশেষ অফার' : "Today's Special Deal"}
            </h2>
            <p className="text-white/60 mt-1">
              {lang === 'bn' ? 'সীমিত সময়ের জন্য ৪০% পর্যন্ত ছাড়' : 'Up to 40% off for limited time only'}
            </p>
          </div>
          {/* Countdown */}
          <div className="flex items-center gap-3">
            {[{ v: timeLeft.h, l: lang === 'bn' ? 'ঘন্টা' : 'HRS' }, { v: timeLeft.m, l: lang === 'bn' ? 'মিনিট' : 'MIN' }, { v: timeLeft.s, l: lang === 'bn' ? 'সেকেন্ড' : 'SEC' }].map((t, i) => (
              <React.Fragment key={t.l}>
                <div className="text-center">
                  <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center">
                    <span className="font-mono font-black text-2xl text-white">{pad(t.v)}</span>
                  </div>
                  <p className="text-white/50 text-[10px] mt-1 font-medium">{t.l}</p>
                </div>
                {i < 2 && <span className="text-white/50 font-bold text-2xl -mt-4">:</span>}
              </React.Fragment>
            ))}
          </div>
          <Link href="/products?badge=sale" className="btn-primary bg-[var(--brand-accent)] hover:bg-amber-500 text-[var(--brand-ink)] font-bold px-8 py-4 rounded-2xl">
            {lang === 'bn' ? 'এখনই কিনুন' : 'Shop Now'}
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}

// ─── Product Section ───────────────────────────────────────────────────────────
function ProductSection({ title, titleBn, href, badge, lang }: { title: string; titleBn: string; href: string; badge?: string; lang: 'en' | 'bn' }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const url = badge ? `/api/products?badge=${badge}&per_page=8` : `/api/products?sort=popular&per_page=8`;
    fetch(url).then(r => r.json()).then(d => { setProducts(d.data ?? []); setLoading(false); }).catch(() => setLoading(false));
  }, [badge]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl">{lang === 'bn' ? titleBn : title}</h2>
          <div className="h-1 w-16 bg-[var(--brand-primary)] rounded-full mt-2" />
        </div>
        <Link href={href} className="btn-secondary text-sm px-5 py-2.5 rounded-full">
          {lang === 'bn' ? 'সব দেখুন' : 'View All'} →
        </Link>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {loading
          ? Array(8).fill(0).map((_, i) => <ProductCardSkeleton key={i} />)
          : products.map((p, i) => <ProductCard key={p.id} product={p} lang={lang} priority={i < 4} />)
        }
        {!loading && products.length === 0 && (
          <div className="col-span-full text-center py-12 text-[var(--brand-ink-muted)]">
            <p className="text-4xl mb-3">🛍️</p>
            <p>{lang === 'bn' ? 'কোনো পণ্য পাওয়া যায়নি' : 'No products found'}</p>
          </div>
        )}
      </div>
    </section>
  );
}

// ─── Testimonials ──────────────────────────────────────────────────────────────
function Testimonials({ lang }: { lang: 'en' | 'bn' }) {
  const reviews = [
    { name: 'Fatima Khatun', loc: 'Dhaka', rating: 5, text: 'Amazing quality and super fast delivery! Got my Eid collection within 2 days.', textBn: 'অসাধারণ মান এবং দ্রুত ডেলিভারি! ঈদের পোশাক ২ দিনেই পেয়েছি।' },
    { name: 'Md. Rafiqul Islam', loc: 'Chittagong', rating: 5, text: 'The return process was hassle-free. ShopSeeMe truly cares about customers.', textBn: 'রিটার্ন প্রক্রিয়া খুবই সহজ ছিল। ShopSeeMe সত্যিই গ্রাহকদের পরোয়া করে।' },
    { name: 'Nusrat Jahan', loc: 'Sylhet', rating: 5, text: 'Finally an online shop that delivers to my area quickly. Love the variety!', textBn: 'অবশেষে একটি অনলাইন শপ যা আমার এলাকায় দ্রুত ডেলিভারি করে।' },
  ];

  return (
    <section className="bg-white py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-10">
          <h2 className="font-display font-bold text-2xl sm:text-3xl">
            {lang === 'bn' ? 'আমাদের গ্রাহকরা কী বলছেন' : 'What Our Customers Say'}
          </h2>
          <p className="text-[var(--brand-ink-muted)] mt-2">
            {lang === 'bn' ? '৫০,০০০+ সন্তুষ্ট গ্রাহক' : 'Trusted by 50,000+ happy customers across Bangladesh'}
          </p>
        </div>
        <div className="grid sm:grid-cols-3 gap-6">
          {reviews.map((r, i) => (
            <div key={i} className="card p-6 space-y-4">
              <div className="flex">
                {Array(r.rating).fill(0).map((_, s) => (
                  <svg key={s} className="w-4 h-4 star-filled" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                  </svg>
                ))}
              </div>
              <p className="text-sm text-[var(--brand-ink-muted)] leading-relaxed italic">
                "{lang === 'bn' ? r.textBn : r.text}"
              </p>
              <div className="flex items-center gap-3 pt-2 border-t border-[var(--brand-border)]">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[var(--brand-primary)] to-[var(--brand-accent)] flex items-center justify-center text-white font-bold text-sm">
                  {r.name[0]}
                </div>
                <div>
                  <p className="font-semibold text-sm">{r.name}</p>
                  <p className="text-xs text-[var(--brand-ink-faint)]">{r.loc}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Newsletter ────────────────────────────────────────────────────────────────
function Newsletter({ lang }: { lang: 'en' | 'bn' }) {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) setSubmitted(true);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
      <div className="rounded-3xl bg-gradient-to-br from-[var(--brand-primary)] to-[#B03030] p-10 text-center text-white">
        <p className="text-4xl mb-4">💌</p>
        <h2 className="font-display font-bold text-3xl mb-2">
          {lang === 'bn' ? 'বিশেষ অফার পান' : 'Get Exclusive Deals'}
        </h2>
        <p className="text-white/80 mb-8 max-w-md mx-auto">
          {lang === 'bn'
            ? 'সাবস্ক্রাইব করুন এবং প্রথম অর্ডারে ১০% ছাড় পান'
            : 'Subscribe and get 10% off your first order + early access to sales'}
        </p>
        {submitted ? (
          <div className="inline-flex items-center gap-2 bg-white/20 text-white px-6 py-3 rounded-full font-semibold">
            ✅ {lang === 'bn' ? 'সাবস্ক্রিপশন সম্পন্ন!' : 'You\'re subscribed!'}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder={lang === 'bn' ? 'আপনার ইমেইল দিন' : 'Enter your email'}
              className="flex-1 px-5 py-3.5 rounded-2xl text-[var(--brand-ink)] text-sm focus:outline-none focus:ring-4 focus:ring-white/30"
              required
            />
            <button type="submit" className="bg-white text-[var(--brand-primary)] font-bold px-8 py-3.5 rounded-2xl hover:bg-gray-50 transition-colors">
              {lang === 'bn' ? 'সাবস্ক্রাইব' : 'Subscribe'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

// ─── Footer ────────────────────────────────────────────────────────────────────
function Footer({ lang }: { lang: 'en' | 'bn' }) {
  return (
    <footer className="bg-[var(--brand-ink)] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 mb-10">
          <div className="col-span-2 sm:col-span-1">
            <div className="font-display font-black text-2xl mb-3">
              Shop<span style={{ color: '#FD4DA1' }}>See</span>Me
            </div>
            <p className="text-white/60 text-sm leading-relaxed">
              {lang === 'bn' ? 'বাংলাদেশের সেরা অনলাইন ফ্যাশন ডেস্টিনেশন' : 'Bangladesh\'s premier online fashion destination'}
            </p>
            <div className="flex gap-3 mt-4">
              {['📘', '📸', '📺'].map((icon, i) => (
                <a key={i} href="#" className="w-9 h-9 bg-white/10 rounded-full flex items-center justify-center hover:bg-white/20 transition-colors text-lg">
                  {icon}
                </a>
              ))}
            </div>
          </div>
          {[
            { title: 'Quick Links', titleBn: 'দ্রুত লিঙ্ক', links: [['New Arrivals', '/products?badge=new_arrival'], ['Sale', '/products?badge=sale'], ['Bundles', '/bundles'], ['Track Order', '/orders']] },
            { title: 'Help', titleBn: 'সাহায্য', links: [['Size Guide', '/size-guide'], ['Return Policy', '/returns'], ['Shipping Info', '/shipping'], ['Contact Us', '/contact']] },
            { title: 'About', titleBn: 'আমাদের সম্পর্কে', links: [['About ShopSeeMe', '/about'], ['Careers', '/careers'], ['Press', '/press'], ['Affiliate', '/affiliate']] },
          ].map((col, i) => (
            <div key={i}>
              <p className="font-semibold mb-4 text-white/90">{lang === 'bn' ? col.titleBn : col.title}</p>
              <ul className="space-y-2">
                {col.links.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href} className="text-sm text-white/60 hover:text-white transition-colors">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-white/10 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-white/40">
          <p>© 2025 ShopSeeMe. {lang === 'bn' ? 'সর্বস্বত্ব সংরক্ষিত।' : 'All rights reserved.'}</p>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
            <Link href="/terms"   className="hover:text-white transition-colors">Terms</Link>
            <Link href="/cookies" className="hover:text-white transition-colors">Cookies</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

// ─── Main HomePage ─────────────────────────────────────────────────────────────
export default function HomePage({ lang = 'en' }: { lang?: 'en' | 'bn' }) {
  return (
    <main>
      <HeroSection lang={lang} />
      <TrustBar lang={lang} />
      <CategoryGrid lang={lang} />
      <FlashSaleBanner lang={lang} />
      <ProductSection title="New Arrivals" titleBn="নতুন পণ্য" href="/products?badge=new_arrival" badge="new_arrival" lang={lang} />
      <ProductSection title="Best Sellers" titleBn="সেরা বিক্রয়" href="/products?sort=popular" lang={lang} />
      <Testimonials lang={lang} />
      <ProductSection title="On Sale" titleBn="ছাড়ে পণ্য" href="/products?badge=sale" badge="sale" lang={lang} />
      <Newsletter lang={lang} />
      <Footer lang={lang} />
    </main>
  );
}
