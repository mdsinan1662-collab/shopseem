'use client';

import React, { useState } from 'react';
import { Navbar } from '@/components/layout/Navbar';

export default function ContactPage() {
  const [form, setForm]       = useState({ name: '', email: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent]       = useState(false);
  const [error, setError]     = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true); setError('');
    try {
      // In production: send via Resend or your email service
      await new Promise(r => setTimeout(r, 1200)); // simulate
      setSent(true);
    } catch {
      setError('Failed to send message. Please try WhatsApp or email us directly.');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {/* Navbar rendered server-side in layout */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 space-y-12">
        <div className="text-center">
          <h1 className="font-display font-black text-4xl text-[var(--brand-ink)]">Contact Us</h1>
          <p className="text-[var(--brand-ink-muted)] mt-2">We're here to help. Reach out any time.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-12">
          {/* Contact info */}
          <div className="space-y-6">
            <h2 className="font-bold text-xl">Get in Touch</h2>
            {[
              { icon: '📱', label: 'WhatsApp (Fastest)', value: '+880 1700-000000',
                href: `https://wa.me/8801700000000?text=Hi ShopSeeMe, I need help with my order.` },
              { icon: '📧', label: 'Email',              value: 'support@shopsee.me',
                href: 'mailto:support@shopsee.me' },
              { icon: '🕐', label: 'Working Hours',      value: 'Sun–Thu, 9am–9pm',
                href: null },
              { icon: '📍', label: 'Address',            value: 'Dhaka, Bangladesh',
                href: null },
            ].map(c => (
              <div key={c.label} className="flex items-start gap-4">
                <div className="w-10 h-10 bg-[var(--brand-border)] rounded-xl flex items-center justify-center text-xl flex-shrink-0">
                  {c.icon}
                </div>
                <div>
                  <p className="text-xs font-semibold text-[var(--brand-ink-muted)] uppercase tracking-wider">{c.label}</p>
                  {c.href ? (
                    <a href={c.href} target={c.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer"
                      className="font-medium text-[var(--brand-primary)] hover:underline">
                      {c.value}
                    </a>
                  ) : (
                    <p className="font-medium">{c.value}</p>
                  )}
                </div>
              </div>
            ))}

            <div className="pt-4">
              <a href="https://wa.me/8801700000000?text=Hi ShopSeeMe, I need help!"
                target="_blank" rel="noopener noreferrer"
                className="btn-primary w-full justify-center rounded-2xl py-4 text-base flex items-center gap-2">
                <span className="text-xl">💬</span>
                Chat on WhatsApp
              </a>
            </div>
          </div>

          {/* Contact form */}
          <div className="card p-6">
            {sent ? (
              <div className="text-center py-8 space-y-4">
                <div className="text-5xl">✅</div>
                <h3 className="font-bold text-xl">Message Sent!</h3>
                <p className="text-[var(--brand-ink-muted)]">We'll get back to you within 24 hours.</p>
                <button onClick={() => { setSent(false); setForm({ name: '', email: '', subject: '', message: '' }); }}
                  className="btn-secondary rounded-xl">Send Another</button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h3 className="font-semibold text-lg">Send a Message</h3>
                {error && <p className="text-sm text-[var(--brand-primary)] bg-red-50 p-3 rounded-xl">⚠️ {error}</p>}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Name *</label>
                    <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                      className="input-base" placeholder="Your name" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Email *</label>
                    <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                      className="input-base" placeholder="you@email.com" required />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Subject *</label>
                  <select value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
                    className="input-base" required>
                    <option value="">Choose a topic...</option>
                    <option value="order">Order Issue</option>
                    <option value="return">Return / Refund</option>
                    <option value="product">Product Question</option>
                    <option value="delivery">Delivery Issue</option>
                    <option value="payment">Payment Issue</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Message *</label>
                  <textarea value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                    rows={4} className="input-base resize-none" placeholder="Describe your issue or question..." required />
                </div>
                <button type="submit" disabled={sending} className="btn-primary w-full py-3.5 rounded-2xl disabled:opacity-50">
                  {sending ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
