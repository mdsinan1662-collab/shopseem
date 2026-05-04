'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

type Mode = 'login' | 'register' | 'forgot';

export default function AuthPage() {
  const router      = useRouter();
  const searchParams = useSearchParams();
  const redirect    = searchParams.get('redirect') ?? '/account';
  const supabase    = createClient();

  const [mode,       setMode]     = useState<Mode>('login');
  const [email,      setEmail]    = useState('');
  const [password,   setPassword] = useState('');
  const [fullName,   setFullName] = useState('');
  const [loading,    setLoading]  = useState(false);
  const [error,      setError]    = useState('');
  const [success,    setSuccess]  = useState('');
  const [showPass,   setShowPass] = useState(false);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess(''); setLoading(true);

    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push(redirect);
        router.refresh();

      } else if (mode === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: { data: { full_name: fullName }, emailRedirectTo: `${window.location.origin}/auth/callback?redirect=${redirect}` },
        });
        if (error) throw error;
        if (data.user && !data.user.email_confirmed_at) {
          setSuccess('Check your email to confirm your account!');
        } else {
          router.push(redirect);
        }

      } else if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/callback?type=recovery`,
        });
        if (error) throw error;
        setSuccess('Password reset link sent to your email!');
      }
    } catch (err: any) {
      setError(err.message ?? 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback?redirect=${redirect}` },
    });
    if (error) { setError(error.message); setLoading(false); }
  };

  const titles = {
    login:    { en: 'Welcome back', sub: 'Sign in to your account' },
    register: { en: 'Create account', sub: 'Join ShopSeeMe today' },
    forgot:   { en: 'Reset password', sub: 'We\'ll email you a reset link' },
  };

  return (
    <div className="min-h-screen bg-[var(--brand-bg)] flex">
      {/* Left branding panel (desktop) */}
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-[var(--brand-ink)] via-[#2a1010] to-[var(--brand-ink)] items-center justify-center p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'repeating-linear-gradient(45deg, #fff 0, #fff 1px, transparent 0, transparent 50%)',
          backgroundSize: '24px 24px',
        }} />
        <div className="relative text-center text-white space-y-6">
          <div className="font-display font-black text-5xl">
            Shop<span style={{ color: '#FD4DA1' }}>See</span>Me
          </div>
          <p className="text-xl text-white/70 max-w-xs">
            Bangladesh's favorite fashion destination
          </p>
          <div className="flex justify-center gap-8 pt-4">
            {[{ v: '50k+', l: 'Customers' }, { v: '2k+', l: 'Products' }, { v: '64', l: 'Districts' }].map(s => (
              <div key={s.l} className="text-center">
                <p className="font-display font-bold text-2xl" style={{ color: '#F5B940' }}>{s.v}</p>
                <p className="text-white/50 text-sm">{s.l}</p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 pt-4 max-w-xs mx-auto text-sm">
            {['🚚 Fast Delivery', '🔒 Secure Payment', '🔄 Easy Returns', '📞 24/7 Support'].map(f => (
              <div key={f} className="flex items-center gap-2 text-white/70">
                <span>{f}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-8">
          {/* Logo (mobile) */}
          <div className="lg:hidden text-center">
            <Link href="/" className="font-display font-black text-3xl">
              Shop<span className="text-[var(--brand-primary)]">SeeMe</span>
            </Link>
          </div>

          {/* Title */}
          <div>
            <h1 className="font-display font-bold text-3xl text-[var(--brand-ink)]">
              {titles[mode].en}
            </h1>
            <p className="text-[var(--brand-ink-muted)] mt-1">{titles[mode].sub}</p>
          </div>

          {/* Error / Success */}
          {error && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200">
              <span className="text-red-500 flex-shrink-0">⚠️</span>
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}
          {success && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-green-50 border border-green-200">
              <span className="text-green-500 flex-shrink-0">✅</span>
              <p className="text-sm text-green-700">{success}</p>
            </div>
          )}

          {/* Google OAuth */}
          {mode !== 'forgot' && (
            <>
              <button
                onClick={handleGoogleAuth}
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 py-3.5 px-6 rounded-2xl border-2 border-[var(--brand-border-dark)] bg-white hover:bg-gray-50 font-medium transition-all hover:border-[var(--brand-ink)] disabled:opacity-50"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Continue with Google
              </button>

              <div className="relative flex items-center gap-4">
                <div className="flex-1 h-px bg-[var(--brand-border)]" />
                <span className="text-xs text-[var(--brand-ink-faint)] font-medium">OR</span>
                <div className="flex-1 h-px bg-[var(--brand-border)]" />
              </div>
            </>
          )}

          {/* Form */}
          <form onSubmit={handleEmailAuth} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-sm font-medium mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  className="input-base"
                  placeholder="Your full name"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1.5">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="input-base"
                placeholder="you@example.com"
                required
                autoComplete="email"
              />
            </div>

            {mode !== 'forgot' && (
              <div>
                <div className="flex justify-between mb-1.5">
                  <label className="text-sm font-medium">Password</label>
                  {mode === 'login' && (
                    <button type="button" onClick={() => setMode('forgot')} className="text-xs text-[var(--brand-primary)] hover:underline">
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="input-base pr-12"
                    placeholder={mode === 'register' ? 'Min. 8 characters' : '••••••••'}
                    required
                    minLength={mode === 'register' ? 8 : 1}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--brand-ink-faint)] hover:text-[var(--brand-ink)]"
                  >
                    {showPass ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-4 text-base rounded-2xl disabled:opacity-50"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Processing...
                </span>
              ) : mode === 'login' ? 'Sign In'
                : mode === 'register' ? 'Create Account'
                : 'Send Reset Link'}
            </button>
          </form>

          {/* Mode toggle */}
          <div className="text-center text-sm">
            {mode === 'login' && (
              <p className="text-[var(--brand-ink-muted)]">
                Don't have an account?{' '}
                <button onClick={() => { setMode('register'); setError(''); }} className="text-[var(--brand-primary)] font-semibold hover:underline">
                  Sign up free
                </button>
              </p>
            )}
            {mode === 'register' && (
              <p className="text-[var(--brand-ink-muted)]">
                Already have an account?{' '}
                <button onClick={() => { setMode('login'); setError(''); }} className="text-[var(--brand-primary)] font-semibold hover:underline">
                  Sign in
                </button>
              </p>
            )}
            {mode === 'forgot' && (
              <button onClick={() => { setMode('login'); setError(''); setSuccess(''); }} className="text-[var(--brand-primary)] font-semibold hover:underline">
                ← Back to Sign In
              </button>
            )}
          </div>

          {mode === 'register' && (
            <p className="text-center text-xs text-[var(--brand-ink-faint)]">
              By creating an account, you agree to our{' '}
              <Link href="/terms" className="hover:underline">Terms</Link> and{' '}
              <Link href="/privacy" className="hover:underline">Privacy Policy</Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
