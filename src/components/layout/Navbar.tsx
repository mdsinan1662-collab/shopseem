'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useCartStore } from '@/store/cart.store';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { usePathname, useRouter } from 'next/navigation';

const NAV_LINKS = [
  { label: 'New Arrivals', labelBn: 'নতুন আগমন', href: '/products?badge=new_arrival' },
  { label: 'Women', labelBn: 'মহিলা', href: '/products?category=women' },
  { label: 'Men', labelBn: 'পুরুষ', href: '/products?category=men' },
  { label: 'Kids', labelBn: 'শিশু', href: '/products?category=kids' },
  { label: 'Sale', labelBn: 'ছাড়', href: '/products?badge=sale', accent: true },
];

interface NavbarProps {
  user?: { id: string; email?: string } | null;
  lang?: 'en' | 'bn';
}

export function Navbar({ user, lang = 'en' }: NavbarProps) {
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { cart } = useCartStore();
  const pathname = usePathname();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');

  const cartCount = cart?.summary?.item_count ?? 0;

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 100);
    }
  }, [searchOpen]);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/products?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setSearchQuery('');
    }
  };

  return (
    <>
      {/* Promo banner */}
      <div className="bg-[var(--brand-ink)] text-white text-xs text-center py-2.5 px-4">
        <span>
          {lang === 'bn'
            ? '🎉 ৳১০০০ এর উপরে অর্ডারে বিনামূল্যে ডেলিভারি • কোড: FREE100'
            : '🎉 Free delivery on orders over ৳1000 • Use code: FREE100'}
        </span>
      </div>

      {/* Main navbar */}
      <nav className={`sticky top-0 z-40 w-full transition-all duration-300 ${
        scrolled
          ? 'bg-white/95 backdrop-blur-md shadow-sm border-b border-[var(--brand-border)]'
          : 'bg-white border-b border-[var(--brand-border)]'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">

            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 flex-shrink-0">
              <div className="relative">
                <span className="font-display font-black text-2xl tracking-tight text-[var(--brand-ink)]">
                  Shop<span className="text-[var(--brand-primary)]">SeeMe</span>
                </span>
                <div className="absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full bg-[var(--brand-accent)]" />
              </div>
            </Link>

            {/* Desktop Nav links */}
            <div className="hidden md:flex items-center gap-1">
              {NAV_LINKS.map(link => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-150 ${
                    link.accent
                      ? 'text-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)]'
                      : 'text-[var(--brand-ink-muted)] hover:text-[var(--brand-ink)] hover:bg-[var(--brand-border)]'
                  } ${pathname.startsWith(link.href.split('?')[0]) ? 'bg-[var(--brand-border)] text-[var(--brand-ink)]' : ''}`}
                >
                  {lang === 'bn' ? link.labelBn : link.label}
                </Link>
              ))}
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-1">
              {/* Search button */}
              <button
                onClick={() => setSearchOpen(true)}
                className="btn-ghost p-2.5 rounded-full"
                aria-label="Search"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>

              {/* Wishlist */}
              <Link href="/wishlist" className="btn-ghost p-2.5 rounded-full relative" aria-label="Wishlist">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </Link>

              {/* Account */}
              {user ? (
                <Link href="/account" className="btn-ghost p-2.5 rounded-full" aria-label="Account">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </Link>
              ) : (
                <Link href="/auth/login" className="hidden md:flex btn-secondary py-2 px-4 text-sm rounded-full">
                  {lang === 'bn' ? 'লগইন' : 'Sign in'}
                </Link>
              )}

              {/* Cart */}
              <button
                onClick={() => setCartOpen(true)}
                className="relative btn-ghost p-2.5 rounded-full"
                aria-label={`Cart (${cartCount} items)`}
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center text-[10px] font-bold text-white bg-[var(--brand-primary)] rounded-full px-1 animate-scale-in">
                    {cartCount > 99 ? '99+' : cartCount}
                  </span>
                )}
              </button>

              {/* Mobile menu */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden btn-ghost p-2.5 rounded-full"
                aria-label="Menu"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  {mobileMenuOpen ? (
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                  )}
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[var(--brand-border)] bg-white animate-fade-in">
            <div className="px-4 py-3 space-y-1">
              {NAV_LINKS.map(link => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`block px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                    link.accent
                      ? 'text-[var(--brand-primary)]'
                      : 'text-[var(--brand-ink-muted)]'
                  }`}
                >
                  {lang === 'bn' ? link.labelBn : link.label}
                </Link>
              ))}
              {!user && (
                <Link href="/auth/login" className="block px-4 py-3 rounded-xl text-sm font-medium text-[var(--brand-primary)]">
                  {lang === 'bn' ? 'লগইন করুন' : 'Sign In / Register'}
                </Link>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Search overlay */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex flex-col animate-fade-in">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setSearchOpen(false)} />
          <div className="relative bg-white shadow-2xl animate-fade-in-up">
            <form onSubmit={handleSearch} className="max-w-2xl mx-auto px-4 py-4 flex gap-3">
              <div className="relative flex-1">
                <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--brand-ink-faint)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder={lang === 'bn' ? 'পণ্য খুঁজুন...' : 'Search for products...'}
                  className="w-full pl-12 pr-4 py-3 rounded-full text-sm border border-[var(--brand-border)] focus:border-[var(--brand-primary)] focus:outline-none focus:ring-4 focus:ring-[rgba(253,77,161,0.1)] transition-all"
                />
              </div>
              <button type="submit" className="btn-primary px-6 rounded-full">
                {lang === 'bn' ? 'খুঁজুন' : 'Search'}
              </button>
              <button type="button" onClick={() => setSearchOpen(false)} className="btn-ghost p-3 rounded-full">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </form>

            {/* Quick links */}
            <div className="max-w-2xl mx-auto px-4 pb-4">
              <p className="text-xs font-medium text-[var(--brand-ink-faint)] mb-2 uppercase tracking-wider">
                {lang === 'bn' ? 'জনপ্রিয় খোঁজ' : 'Popular searches'}
              </p>
              <div className="flex flex-wrap gap-2">
                {['Kurti', 'Salwar Set', 'Saree', 'T-shirt', 'Jeans', 'Eid Collection'].map(term => (
                  <button
                    key={term}
                    onClick={() => {
                      router.push(`/products?q=${encodeURIComponent(term)}`);
                      setSearchOpen(false);
                    }}
                    className="px-3 py-1.5 text-xs bg-[var(--brand-border)] text-[var(--brand-ink-muted)] rounded-full hover:bg-[var(--brand-primary-light)] hover:text-[var(--brand-primary)] transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cart Drawer */}
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} lang={lang} />
    </>
  );
}
