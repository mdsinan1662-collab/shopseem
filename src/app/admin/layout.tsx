// src/app/admin/layout.tsx
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

const NAV_ITEMS = [
  { href: '/admin',            label: 'Dashboard',   icon: '📊' },
  { href: '/admin/products',   label: 'Products',    icon: '👗' },
  { href: '/admin/orders',     label: 'Orders',      icon: '📦' },
  { href: '/admin/inventory',  label: 'Inventory',   icon: '🏭' },
  { href: '/admin/customers',  label: 'Customers',   icon: '👥' },
  { href: '/admin/coupons',    label: 'Coupons',     icon: '🎟️' },
  { href: '/admin/reviews',    label: 'Reviews',     icon: '⭐' },
  { href: '/admin/returns',    label: 'Returns',     icon: '🔄' },
  { href: '/admin/analytics',  label: 'Analytics',   icon: '📈' },
  { href: '/admin/settings',   label: 'Settings',    icon: '⚙️' },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/auth/login?redirect=/admin');

  const { data: profile } = await createAdminClient()
    .from('profiles').select('role, full_name').eq('id', user.id).single();

  if (!['admin', 'super_admin'].includes(profile?.role ?? '')) {
    redirect('/?error=unauthorized');
  }

  return (
    <div className="min-h-screen bg-[var(--brand-bg)] flex">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 bg-[var(--brand-ink)] text-white fixed inset-y-0 z-30">
        {/* Logo */}
        <div className="px-5 py-5 border-b border-white/10">
          <Link href="/admin" className="font-display font-black text-xl">
            Shop<span style={{ color: '#FD4DA1' }}>See</span>Me
            <span className="text-white/50 text-xs font-normal ml-2">Admin</span>
          </Link>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/70 hover:text-white hover:bg-white/10 transition-all"
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        {/* User */}
        <div className="px-4 py-4 border-t border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[var(--brand-primary)] to-[var(--brand-accent)] flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
              {(profile?.full_name ?? user.email ?? 'A')[0].toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">{profile?.full_name ?? 'Admin'}</p>
              <p className="text-xs text-white/50 truncate">{user.email}</p>
            </div>
          </div>
          <Link href="/" className="mt-3 flex items-center gap-2 text-xs text-white/50 hover:text-white transition-colors">
            ← Back to Store
          </Link>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 lg:ml-60 min-h-screen">
        {/* Top bar */}
        <header className="bg-white border-b border-[var(--brand-border)] px-6 py-4 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3 lg:hidden">
            <Link href="/admin" className="font-display font-bold text-lg">
              Shop<span className="text-[var(--brand-primary)]">SeeMe</span>
            </Link>
          </div>
          <div className="flex items-center gap-3 ml-auto">
            <span className="badge bg-green-50 text-green-700 text-xs capitalize">{profile?.role?.replace('_', ' ')}</span>
            <a href="/" target="_blank" className="btn-ghost text-sm py-1.5 px-3 rounded-lg">
              View Store ↗
            </a>
          </div>
        </header>

        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
