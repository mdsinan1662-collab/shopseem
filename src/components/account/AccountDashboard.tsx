'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import type { Order, WishlistItem, Profile, Address } from '@/types';

type Tab = 'overview' | 'orders' | 'wishlist' | 'addresses' | 'returns' | 'settings';

const TABS: { id: Tab; label: string; labelBn: string; icon: string }[] = [
  { id: 'overview',   label: 'Overview',   labelBn: 'সংক্ষিপ্ত',   icon: '🏠' },
  { id: 'orders',     label: 'My Orders',  labelBn: 'আমার অর্ডার', icon: '📦' },
  { id: 'wishlist',   label: 'Wishlist',   labelBn: 'উইশলিস্ট',   icon: '❤️' },
  { id: 'addresses',  label: 'Addresses',  labelBn: 'ঠিকানা',      icon: '📍' },
  { id: 'returns',    label: 'Returns',    labelBn: 'রিটার্ন',      icon: '🔄' },
  { id: 'settings',   label: 'Settings',   labelBn: 'সেটিংস',      icon: '⚙️' },
];

const ORDER_STATUS_COLORS: Record<string, string> = {
  pending:           'bg-yellow-50 text-yellow-700',
  confirmed:         'bg-blue-50 text-blue-700',
  packed:            'bg-indigo-50 text-indigo-700',
  shipped:           'bg-purple-50 text-purple-700',
  out_for_delivery:  'bg-orange-50 text-orange-700',
  delivered:         'bg-green-50 text-green-700',
  cancelled:         'bg-red-50 text-red-700',
  returned:          'bg-gray-50 text-gray-700',
};

export function AccountDashboard({ user, profile, lang = 'en' }: {
  user: { id: string; email: string };
  profile: Profile;
  lang?: 'en' | 'bn';
}) {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [orders,    setOrders]    = useState<Order[]>([]);
  const [wishlist,  setWishlist]  = useState<WishlistItem[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading,   setLoading]   = useState<Record<Tab, boolean>>({ overview: false, orders: false, wishlist: false, addresses: false, returns: false, settings: false });

  const setTabLoading = (tab: Tab, val: boolean) => setLoading(l => ({ ...l, [tab]: val }));

  useEffect(() => {
    if (activeTab === 'orders' && orders.length === 0) {
      setTabLoading('orders', true);
      fetch('/api/orders').then(r => r.json()).then(d => { setOrders(d.data ?? []); setTabLoading('orders', false); });
    }
    if (activeTab === 'wishlist' && wishlist.length === 0) {
      setTabLoading('wishlist', true);
      fetch('/api/wishlist').then(r => r.json()).then(d => { setWishlist(d.data ?? []); setTabLoading('wishlist', false); });
    }
    if (activeTab === 'addresses' && addresses.length === 0) {
      setTabLoading('addresses', true);
      fetch('/api/account/addresses').then(r => r.json()).then(d => { setAddresses(d.data ?? []); setTabLoading('addresses', false); });
    }
  }, [activeTab]);

  const t = (en: string, bn: string) => lang === 'bn' ? bn : en;
  const firstName = profile.full_name?.split(' ')[0] ?? user.email.split('@')[0];

  return (
    <div className="min-h-screen bg-[var(--brand-bg)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--brand-primary)] to-[var(--brand-accent)] flex items-center justify-center text-white font-display font-bold text-xl">
            {firstName[0].toUpperCase()}
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl">
              {t(`Welcome back, ${firstName}!`, `স্বাগতম, ${firstName}!`)}
            </h1>
            <p className="text-sm text-[var(--brand-ink-muted)]">{user.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-8">
          {/* Sidebar nav */}
          <nav className="space-y-1">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all text-left ${
                  activeTab === tab.id
                    ? 'bg-[var(--brand-primary-light)] text-[var(--brand-primary)]'
                    : 'text-[var(--brand-ink-muted)] hover:bg-[var(--brand-border)] hover:text-[var(--brand-ink)]'
                }`}
              >
                <span className="text-lg">{tab.icon}</span>
                {lang === 'bn' ? tab.labelBn : tab.label}
              </button>
            ))}
            <div className="pt-4 border-t border-[var(--brand-border)]">
              <form action="/api/auth/signout" method="POST">
                <button type="submit" className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)] transition-all text-left">
                  <span className="text-lg">🚪</span>
                  {t('Sign Out', 'লগআউট')}
                </button>
              </form>
            </div>
          </nav>

          {/* Content area */}
          <div className="min-w-0">

            {/* ── Overview ── */}
            {activeTab === 'overview' && (
              <div className="space-y-6 animate-fade-in-up">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    { label: t('Total Orders', 'মোট অর্ডার'),     value: orders.length || '—', icon: '📦', href: '/account?tab=orders'   },
                    { label: t('Pending',      'অপেক্ষমান'),       value: orders.filter(o => o.status === 'pending').length || '—', icon: '⏳', href: '' },
                    { label: t('Wishlist',     'উইশলিস্ট'),        value: wishlist.length || '—', icon: '❤️', href: '/account?tab=wishlist' },
                    { label: t('Addresses',    'সংরক্ষিত ঠিকানা'), value: addresses.length || '—', icon: '📍', href: '/account?tab=addresses' },
                  ].map((stat, i) => (
                    <div key={i} className="card p-4 space-y-1" onClick={() => stat.href && setActiveTab(stat.href.includes('orders') ? 'orders' : stat.href.includes('wishlist') ? 'wishlist' : 'addresses')}>
                      <span className="text-2xl">{stat.icon}</span>
                      <p className="font-bold text-2xl text-[var(--brand-ink)]">{stat.value}</p>
                      <p className="text-xs text-[var(--brand-ink-muted)]">{stat.label}</p>
                    </div>
                  ))}
                </div>

                {/* Recent orders preview */}
                <div className="card p-6">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-semibold">{t('Recent Orders', 'সাম্প্রতিক অর্ডার')}</h3>
                    <button onClick={() => setActiveTab('orders')} className="text-sm text-[var(--brand-primary)] hover:underline">{t('View All', 'সব দেখুন')}</button>
                  </div>
                  {orders.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-4xl mb-3">🛍️</p>
                      <p className="text-sm text-[var(--brand-ink-muted)]">{t("You haven't ordered yet", 'আপনি এখনো কিছু অর্ডার করেননি')}</p>
                      <Link href="/products" className="btn-primary mt-4 inline-flex">{t('Start Shopping', 'কেনাকাটা শুরু করুন')}</Link>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {orders.slice(0, 3).map(order => (
                        <OrderRow key={order.id} order={order} lang={lang} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── Orders ── */}
            {activeTab === 'orders' && (
              <div className="space-y-4 animate-fade-in-up">
                <h2 className="font-semibold text-lg">{t('My Orders', 'আমার অর্ডার')}</h2>
                {loading.orders ? (
                  Array(4).fill(0).map((_, i) => <div key={i} className="card p-5 h-24 skeleton" />)
                ) : orders.length === 0 ? (
                  <div className="card p-10 text-center">
                    <p className="text-5xl mb-4">📦</p>
                    <p className="font-semibold">{t('No orders yet', 'কোনো অর্ডার নেই')}</p>
                    <Link href="/products" className="btn-primary mt-4 inline-flex">{t('Shop Now', 'কেনাকাটা করুন')}</Link>
                  </div>
                ) : (
                  orders.map(order => <OrderRow key={order.id} order={order} lang={lang} expanded />)
                )}
              </div>
            )}

            {/* ── Wishlist ── */}
            {activeTab === 'wishlist' && (
              <div className="space-y-4 animate-fade-in-up">
                <h2 className="font-semibold text-lg">{t('My Wishlist', 'আমার উইশলিস্ট')} ({wishlist.length})</h2>
                {loading.wishlist ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {Array(6).fill(0).map((_, i) => <div key={i} className="card h-60 skeleton" />)}
                  </div>
                ) : wishlist.length === 0 ? (
                  <div className="card p-10 text-center">
                    <p className="text-5xl mb-4">❤️</p>
                    <p className="font-semibold">{t('Wishlist is empty', 'উইশলিস্ট খালি')}</p>
                    <Link href="/products" className="btn-primary mt-4 inline-flex">{t('Discover Products', 'পণ্য দেখুন')}</Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {wishlist.map(item => (
                      <Link key={item.id} href={`/products/${(item.product as any)?.slug}`} className="card group overflow-hidden hover:shadow-md transition-all">
                        <div className="aspect-[3/4] bg-[var(--brand-border)] relative overflow-hidden">
                          {(item.product as any)?.media?.[0]?.url && (
                            <img src={(item.product as any).media[0].url} alt={(item.product as any).name_en}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                          )}
                        </div>
                        <div className="p-3">
                          <p className="text-sm font-medium line-clamp-1">{(item.product as any)?.name_en}</p>
                          <p className="text-sm font-bold text-[var(--brand-primary)] mt-1">
                            ৳{((item.product as any)?.sale_price ?? (item.product as any)?.base_price ?? 0).toLocaleString()}
                          </p>
                          <button
                            onClick={async e => {
                              e.preventDefault();
                              await fetch('/api/cart', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ product_id: item.product_id }) });
                            }}
                            className="btn-primary w-full mt-2 text-xs py-2.5 rounded-xl"
                          >
                            {t('Add to Cart', 'কার্টে যোগ')}
                          </button>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── Addresses ── */}
            {activeTab === 'addresses' && (
              <div className="space-y-4 animate-fade-in-up">
                <div className="flex justify-between items-center">
                  <h2 className="font-semibold text-lg">{t('Saved Addresses', 'সংরক্ষিত ঠিকানা')}</h2>
                  <button className="btn-primary text-sm py-2.5 px-5 rounded-xl">+ {t('Add Address', 'ঠিকানা যোগ')}</button>
                </div>
                {addresses.map(addr => (
                  <div key={addr.id} className="card p-5 flex items-start gap-4">
                    <span className="text-2xl mt-0.5">{addr.type === 'home' ? '🏠' : addr.type === 'office' ? '🏢' : '📍'}</span>
                    <div className="flex-1">
                      {addr.is_default && <span className="badge badge-new text-xs mb-2">{t('Default', 'ডিফল্ট')}</span>}
                      <p className="font-semibold">{addr.recipient_name}</p>
                      <p className="text-sm text-[var(--brand-ink-muted)]">{addr.phone}</p>
                      <p className="text-sm text-[var(--brand-ink-muted)] mt-1">
                        {[addr.address_line1, addr.address_line2, addr.city, addr.district, addr.division].filter(Boolean).join(', ')}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button className="btn-ghost text-sm py-1.5 px-3 rounded-lg">{t('Edit', 'সম্পাদনা')}</button>
                      <button className="btn-ghost text-sm py-1.5 px-3 rounded-lg text-[var(--brand-primary)]">{t('Delete', 'মুছুন')}</button>
                    </div>
                  </div>
                ))}
                {addresses.length === 0 && (
                  <div className="card p-10 text-center">
                    <p className="text-4xl mb-3">📍</p>
                    <p className="text-[var(--brand-ink-muted)]">{t('No saved addresses', 'কোনো ঠিকানা সংরক্ষিত নেই')}</p>
                  </div>
                )}
              </div>
            )}

            {/* ── Settings ── */}
            {activeTab === 'settings' && (
              <div className="space-y-6 animate-fade-in-up">
                <h2 className="font-semibold text-lg">{t('Account Settings', 'অ্যাকাউন্ট সেটিংস')}</h2>
                <div className="card p-6 space-y-5">
                  <h3 className="font-medium">{t('Personal Information', 'ব্যক্তিগত তথ্য')}</h3>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1.5">{t('Full Name', 'পুরো নাম')}</label>
                      <input defaultValue={profile.full_name ?? ''} className="input-base" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1.5">{t('Phone', 'ফোন')}</label>
                      <input defaultValue={profile.phone ?? ''} className="input-base" placeholder="01XXXXXXXXX" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1.5">{t('Email', 'ইমেইল')}</label>
                      <input defaultValue={user.email} className="input-base" disabled />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1.5">{t('Language', 'ভাষা')}</label>
                      <select defaultValue={profile.preferred_lang} className="input-base">
                        <option value="en">English</option>
                        <option value="bn">বাংলা</option>
                      </select>
                    </div>
                  </div>
                  <button className="btn-primary">{t('Save Changes', 'পরিবর্তন সংরক্ষণ')}</button>
                </div>

                <div className="card p-6 space-y-4">
                  <h3 className="font-medium text-[var(--brand-primary)]">{t('Danger Zone', 'বিপজ্জনক অঞ্চল')}</h3>
                  <p className="text-sm text-[var(--brand-ink-muted)]">
                    {t('Deleting your account will remove all your data permanently.', 'আপনার অ্যাকাউন্ট মুছলে সব ডেটা স্থায়ীভাবে মুছে যাবে।')}
                  </p>
                  <button className="btn-secondary text-[var(--brand-primary)] border-[var(--brand-primary)] text-sm">
                    {t('Delete Account', 'অ্যাকাউন্ট মুছুন')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Order Row Component ────────────────────────────────────────────────────────
function OrderRow({ order, lang, expanded = false }: { order: Order; lang: 'en' | 'bn'; expanded?: boolean }) {
  const statusClass = ORDER_STATUS_COLORS[order.status] ?? 'bg-gray-50 text-gray-700';
  return (
    <div className="card p-5 space-y-3 hover:shadow-md transition-shadow">
      <div className="flex flex-wrap items-start gap-3 justify-between">
        <div>
          <p className="font-mono font-bold text-sm">{order.order_number}</p>
          <p className="text-xs text-[var(--brand-ink-muted)] mt-0.5">
            {new Date(order.created_at).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-BD', { year: 'numeric', month: 'short', day: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`badge ${statusClass} capitalize`}>{order.status.replace('_', ' ')}</span>
          <span className="font-bold text-sm">৳{order.total_amount.toLocaleString()}</span>
        </div>
      </div>

      {expanded && order.items && (
        <div className="flex gap-2 overflow-x-auto thin-scroll">
          {order.items.slice(0, 5).map(item => (
            <div key={item.id} className="flex-shrink-0">
              {item.image_url ? (
                <img src={item.image_url} alt={item.product_name} className="w-14 h-16 rounded-lg object-cover bg-[var(--brand-border)]" />
              ) : (
                <div className="w-14 h-16 rounded-lg bg-[var(--brand-border)] flex items-center justify-center text-xs text-[var(--brand-ink-faint)]">No img</div>
              )}
            </div>
          ))}
          {(order.items.length ?? 0) > 5 && (
            <div className="flex-shrink-0 w-14 h-16 rounded-lg bg-[var(--brand-border)] flex items-center justify-center text-sm font-bold text-[var(--brand-ink-muted)]">
              +{(order.items.length ?? 0) - 5}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Link href={`/orders/${order.id}`} className="btn-secondary text-xs py-2 px-4 rounded-xl">
          {lang === 'bn' ? 'বিস্তারিত দেখুন' : 'View Details'}
        </Link>
        {order.status === 'delivered' && (
          <button className="btn-ghost text-xs py-2 px-4 rounded-xl text-[var(--brand-primary)]">
            {lang === 'bn' ? 'পুনরায় অর্ডার' : 'Reorder'}
          </button>
        )}
        {(order.status === 'pending' || order.status === 'confirmed') && (
          <button className="btn-ghost text-xs py-2 px-4 rounded-xl text-[var(--brand-primary)]">
            {lang === 'bn' ? 'বাতিল করুন' : 'Cancel'}
          </button>
        )}
        <Link href={`/invoices/${order.id}`} className="btn-ghost text-xs py-2 px-4 rounded-xl">
          📄 {lang === 'bn' ? 'ইনভয়েস' : 'Invoice'}
        </Link>
      </div>
    </div>
  );
}
