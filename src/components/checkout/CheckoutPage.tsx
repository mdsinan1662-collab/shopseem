'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCartStore } from '@/store/cart.store';
import type { DeliveryZone } from '@/types';

type Step = 'address' | 'delivery' | 'payment' | 'review';

const STEPS: { id: Step; label: string; labelBn: string }[] = [
  { id: 'address',  label: 'Address',  labelBn: 'ঠিকানা'  },
  { id: 'delivery', label: 'Delivery', labelBn: 'ডেলিভারি' },
  { id: 'payment',  label: 'Payment',  labelBn: 'পেমেন্ট'  },
  { id: 'review',   label: 'Review',   labelBn: 'পর্যালোচনা' },
];

const DIVISIONS = ['Dhaka', 'Chittagong', 'Sylhet', 'Rajshahi', 'Khulna', 'Barisal', 'Mymensingh', 'Rangpur'];

interface CheckoutFormData {
  recipient_name: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  district: string;
  division: string;
  postal_code: string;
  delivery_zone_id: string;
  payment_method: 'sslcommerz' | 'cod';
  coupon_code: string;
  customer_note: string;
  guest_email: string;
}

export default function CheckoutPage({ lang = 'en', user }: { lang?: 'en' | 'bn'; user?: any }) {
  const router = useRouter();
  const { cart } = useCartStore();
  const [step, setStep] = useState<Step>('address');
  const [submitting, setSubmitting] = useState(false);
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [selectedZone, setSelectedZone] = useState<DeliveryZone | null>(null);
  const [form, setForm] = useState<CheckoutFormData>({
    recipient_name: user?.profile?.full_name ?? '',
    phone: user?.profile?.phone ?? '',
    address_line1: '', address_line2: '', city: '',
    district: '', division: 'Dhaka', postal_code: '',
    delivery_zone_id: '', payment_method: 'cod',
    coupon_code: '', customer_note: '', guest_email: '',
  });

  const activeItems = cart?.items?.filter((i: any) => !i.saved_for_later) ?? [];
  const subtotal   = activeItems.reduce((s: number, i: any) => s + i.line_total, 0);
  const shipping   = selectedZone
    ? (selectedZone.free_above && subtotal >= selectedZone.free_above ? 0 : selectedZone.base_fee)
    : 0;
  const tax        = Math.round((subtotal - 0) * 0.15 * 100) / 100;
  const total      = subtotal + shipping + tax;

  useEffect(() => {
    fetch('/api/shipping/zones').then(r => r.json()).then(d => setZones(d.data ?? []));
  }, []);

  const update = (field: keyof CheckoutFormData, value: string) =>
    setForm(f => ({ ...f, [field]: value }));

  const stepIdx   = STEPS.findIndex(s => s.id === step);
  const canNext   = stepIdx < STEPS.length - 1;
  const canBack   = stepIdx > 0;
  const nextStep  = () => canNext && setStep(STEPS[stepIdx + 1].id);
  const backStep  = () => canBack && setStep(STEPS[stepIdx - 1].id);

  const handleZoneSelect = (zone: DeliveryZone) => {
    setSelectedZone(zone);
    update('delivery_zone_id', zone.id);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shipping_address: {
            recipient_name: form.recipient_name,
            phone: form.phone,
            address_line1: form.address_line1,
            address_line2: form.address_line2,
            city: form.city,
            district: form.district,
            division: form.division,
            postal_code: form.postal_code,
            country: 'Bangladesh',
          },
          billing_same_as_shipping: true,
          payment_method: form.payment_method,
          delivery_zone_id: form.delivery_zone_id,
          coupon_code: form.coupon_code || undefined,
          customer_note: form.customer_note || undefined,
          guest_email: !user ? form.guest_email : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Order failed');
      if (data.data.payment_url) {
        window.location.href = data.data.payment_url;
      } else {
        router.push(`/orders/${data.data.order_id}?placed=true`);
      }
    } catch (err: any) {
      alert(err.message);
      setSubmitting(false);
    }
  };

  const t = (en: string, bn: string) => lang === 'bn' ? bn : en;

  return (
    <div className="min-h-screen bg-[var(--brand-bg)]">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8 text-center">
          <h1 className="font-display font-bold text-2xl">{t('Checkout', 'চেকআউট')}</h1>
        </div>

        {/* Step indicator */}
        <div className="flex items-center justify-center mb-10">
          {STEPS.map((s, i) => (
            <React.Fragment key={s.id}>
              <button
                onClick={() => i < stepIdx && setStep(s.id)}
                className={`flex items-center gap-2 text-sm font-medium transition-colors ${
                  s.id === step ? 'text-[var(--brand-primary)]' :
                  i < stepIdx ? 'text-[var(--brand-secondary)] cursor-pointer' :
                  'text-[var(--brand-ink-faint)] cursor-default'
                }`}
              >
                <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${
                  s.id === step ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white' :
                  i < stepIdx ? 'border-[var(--brand-secondary)] bg-[var(--brand-secondary)] text-white' :
                  'border-[var(--brand-border-dark)] text-[var(--brand-ink-faint)]'
                }`}>
                  {i < stepIdx ? '✓' : i + 1}
                </span>
                <span className="hidden sm:inline">{lang === 'bn' ? s.labelBn : s.label}</span>
              </button>
              {i < STEPS.length - 1 && (
                <div className={`h-px flex-1 mx-3 max-w-12 transition-all ${i < stepIdx ? 'bg-[var(--brand-secondary)]' : 'bg-[var(--brand-border)]'}`} />
              )}
            </React.Fragment>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8">
          {/* Left — form area */}
          <div className="space-y-6">

            {/* STEP: Address */}
            {step === 'address' && (
              <div className="card p-6 space-y-5 animate-fade-in-up">
                <h2 className="font-semibold text-lg">{t('Shipping Address', 'শিপিং ঠিকানা')}</h2>
                {!user && (
                  <div>
                    <label className="block text-sm font-medium mb-1.5">{t('Email', 'ইমেইল')} *</label>
                    <input type="email" value={form.guest_email} onChange={e => update('guest_email', e.target.value)}
                      className="input-base" placeholder="your@email.com" required />
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1.5">{t('Full Name', 'পুরো নাম')} *</label>
                    <input type="text" value={form.recipient_name} onChange={e => update('recipient_name', e.target.value)}
                      className="input-base" placeholder={t('Your full name', 'আপনার পুরো নাম')} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">{t('Phone', 'ফোন নম্বর')} *</label>
                    <input type="tel" value={form.phone} onChange={e => update('phone', e.target.value)}
                      className="input-base" placeholder="01XXXXXXXXX" required />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">{t('Address Line 1', 'ঠিকানা ১')} *</label>
                  <input type="text" value={form.address_line1} onChange={e => update('address_line1', e.target.value)}
                    className="input-base" placeholder={t('House/flat, road, area', 'বাড়ি/ফ্ল্যাট, রোড, এলাকা')} required />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">{t('Address Line 2', 'ঠিকানা ২')} <span className="text-[var(--brand-ink-faint)]">(optional)</span></label>
                  <input type="text" value={form.address_line2} onChange={e => update('address_line2', e.target.value)}
                    className="input-base" placeholder={t('Landmark, nearby area', 'ল্যান্ডমার্ক, কাছের এলাকা')} />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1.5">{t('City', 'শহর')} *</label>
                    <input type="text" value={form.city} onChange={e => update('city', e.target.value)}
                      className="input-base" placeholder="Dhaka" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">{t('District', 'জেলা')} *</label>
                    <input type="text" value={form.district} onChange={e => update('district', e.target.value)}
                      className="input-base" placeholder="Dhaka" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">{t('Division', 'বিভাগ')} *</label>
                    <select value={form.division} onChange={e => update('division', e.target.value)} className="input-base">
                      {DIVISIONS.map(d => <option key={d}>{d}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">{t('Postal Code', 'পোস্টাল কোড')}</label>
                  <input type="text" value={form.postal_code} onChange={e => update('postal_code', e.target.value)}
                    className="input-base w-40" placeholder="1200" />
                </div>
              </div>
            )}

            {/* STEP: Delivery */}
            {step === 'delivery' && (
              <div className="card p-6 space-y-4 animate-fade-in-up">
                <h2 className="font-semibold text-lg">{t('Delivery Option', 'ডেলিভারি বিকল্প')}</h2>
                {zones.length === 0 ? (
                  <div className="space-y-3">{Array(3).fill(0).map((_,i) => <div key={i} className="skeleton h-20 rounded-xl" />)}</div>
                ) : (
                  <div className="space-y-3">
                    {zones.map(zone => {
                      const fee = zone.free_above && subtotal >= zone.free_above ? 0 : zone.base_fee;
                      return (
                        <label key={zone.id}
                          className={`flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                            form.delivery_zone_id === zone.id
                              ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-light)]'
                              : 'border-[var(--brand-border)] hover:border-[var(--brand-border-dark)]'
                          }`}>
                          <input type="radio" name="zone" value={zone.id}
                            checked={form.delivery_zone_id === zone.id}
                            onChange={() => handleZoneSelect(zone)} className="mt-1 accent-[var(--brand-primary)]" />
                          <div className="flex-1">
                            <div className="flex justify-between">
                              <span className="font-semibold text-sm">{zone.name}</span>
                              <span className="font-bold text-sm text-[var(--brand-primary)]">
                                {fee === 0 ? '🎉 Free' : `৳${fee}`}
                              </span>
                            </div>
                            <p className="text-xs text-[var(--brand-ink-muted)] mt-0.5">
                              Estimated delivery: {zone.est_days_min}–{zone.est_days_max} working days
                            </p>
                            {zone.free_above && fee > 0 && (
                              <p className="text-xs text-[var(--brand-secondary)] mt-0.5">
                                Free shipping on orders over ৳{zone.free_above.toLocaleString()}
                              </p>
                            )}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium mb-1.5">{t('Order Note', 'অর্ডার নোট')} <span className="text-[var(--brand-ink-faint)]">(optional)</span></label>
                  <textarea value={form.customer_note} onChange={e => update('customer_note', e.target.value)}
                    className="input-base resize-none" rows={3}
                    placeholder={t('Special instructions for delivery...', 'ডেলিভারির জন্য বিশেষ নির্দেশনা...')} />
                </div>
              </div>
            )}

            {/* STEP: Payment */}
            {step === 'payment' && (
              <div className="card p-6 space-y-5 animate-fade-in-up">
                <h2 className="font-semibold text-lg">{t('Payment Method', 'পেমেন্ট পদ্ধতি')}</h2>
                <div className="space-y-3">
                  {[
                    { id: 'sslcommerz', label: 'Card / Mobile Banking', labelBn: 'কার্ড / মোবাইল ব্যাংকিং',
                      desc: 'Visa, MasterCard, bKash, Nagad, Rocket and more', icon: '💳' },
                    { id: 'cod', label: 'Cash on Delivery', labelBn: 'ক্যাশ অন ডেলিভারি',
                      desc: 'Pay when your order arrives', icon: '💵' },
                  ].map(method => (
                    <label key={method.id}
                      className={`flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                        form.payment_method === method.id
                          ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-light)]'
                          : 'border-[var(--brand-border)] hover:border-[var(--brand-border-dark)]'
                      }`}>
                      <input type="radio" name="payment" value={method.id}
                        checked={form.payment_method === method.id}
                        onChange={() => update('payment_method', method.id as any)}
                        className="mt-1 accent-[var(--brand-primary)]" />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xl">{method.icon}</span>
                          <span className="font-semibold text-sm">{lang === 'bn' ? method.labelBn : method.label}</span>
                        </div>
                        <p className="text-xs text-[var(--brand-ink-muted)] mt-1">{method.desc}</p>
                        {method.id === 'sslcommerz' && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {['💳 VISA', '💳 MasterCard', '📱 bKash', '📱 Nagad', '📱 Rocket'].map(p => (
                              <span key={p} className="text-[10px] bg-white border border-[var(--brand-border)] px-2 py-0.5 rounded-full">{p}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </label>
                  ))}
                </div>

                {/* Coupon code */}
                <div className="border-t border-[var(--brand-border)] pt-4">
                  <label className="block text-sm font-medium mb-1.5">{t('Coupon Code', 'কুপন কোড')}</label>
                  <div className="flex gap-2">
                    <input type="text" value={form.coupon_code}
                      onChange={e => update('coupon_code', e.target.value.toUpperCase())}
                      className="input-base flex-1 uppercase" placeholder="SAVE20" />
                    <button className="btn-secondary rounded-xl px-4 text-sm">{t('Apply', 'প্রয়োগ')}</button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP: Review */}
            {step === 'review' && (
              <div className="card p-6 space-y-5 animate-fade-in-up">
                <h2 className="font-semibold text-lg">{t('Review Order', 'অর্ডার পর্যালোচনা')}</h2>

                <div className="space-y-3">
                  {activeItems.map((item: any) => (
                    <div key={item.id} className="flex items-center gap-3 p-3 bg-[var(--brand-border)] rounded-xl">
                      {item.product?.media?.[0]?.url && (
                        <img src={item.product.media[0].url} alt={item.product.name_en}
                          className="w-14 h-16 object-cover rounded-lg flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium line-clamp-1">{item.product?.name_en}</p>
                        {item.variant && (
                          <p className="text-xs text-[var(--brand-ink-muted)]">
                            {[item.variant.color, item.variant.size].filter(Boolean).join(' / ')}
                          </p>
                        )}
                        <p className="text-xs text-[var(--brand-ink-muted)]">Qty: {item.quantity}</p>
                      </div>
                      <p className="font-bold text-sm">৳{item.line_total?.toLocaleString()}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-[var(--brand-border)] rounded-xl p-4 space-y-2 text-sm">
                  <p className="font-semibold">{t('Delivering to', 'ডেলিভারি ঠিকানা')}</p>
                  <p className="text-[var(--brand-ink-muted)]">
                    {form.recipient_name} · {form.phone}<br />
                    {form.address_line1}, {form.city}, {form.division}
                  </p>
                  <p className="font-semibold pt-2">{t('Payment', 'পেমেন্ট')}</p>
                  <p className="text-[var(--brand-ink-muted)]">
                    {form.payment_method === 'cod' ? t('Cash on Delivery', 'ক্যাশ অন ডেলিভারি') : 'SSLCommerz'}
                  </p>
                </div>
              </div>
            )}

            {/* Navigation buttons */}
            <div className="flex gap-3">
              {canBack && (
                <button onClick={backStep} className="btn-secondary flex-1 py-3.5 rounded-2xl">
                  ← {t('Back', 'পিছনে')}
                </button>
              )}
              {canNext ? (
                <button onClick={nextStep} className="btn-primary flex-1 py-3.5 rounded-2xl">
                  {t('Continue', 'পরবর্তী')} →
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="btn-primary flex-1 py-3.5 rounded-2xl disabled:opacity-50">
                  {submitting ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                      </svg>
                      {t('Placing Order...', 'অর্ডার দেওয়া হচ্ছে...')}
                    </span>
                  ) : (
                    `🎉 ${t('Place Order', 'অর্ডার দিন')} — ৳${total.toLocaleString()}`
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Right — order summary */}
          <div className="space-y-4">
            <div className="card p-5 space-y-4 sticky top-24">
              <h3 className="font-semibold">{t('Order Summary', 'অর্ডার সারসংক্ষেপ')}</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-[var(--brand-ink-muted)]">
                  <span>{t('Subtotal', 'সাবটোটাল')} ({activeItems.length} items)</span>
                  <span className="font-medium text-[var(--brand-ink)]">৳{subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-[var(--brand-ink-muted)]">
                  <span>{t('Shipping', 'শিপিং')}</span>
                  <span className={shipping === 0 ? 'text-green-600 font-medium' : 'font-medium text-[var(--brand-ink)]'}>
                    {shipping === 0 ? (selectedZone ? '🎉 Free' : t('Select zone', 'জোন বেছে নিন')) : `৳${shipping}`}
                  </span>
                </div>
                <div className="flex justify-between text-[var(--brand-ink-muted)]">
                  <span>{t('VAT (15%)', 'ভ্যাট (১৫%)')}</span>
                  <span className="font-medium text-[var(--brand-ink)]">৳{tax.toLocaleString()}</span>
                </div>
                <div className="border-t border-[var(--brand-border)] pt-2 flex justify-between font-bold text-base">
                  <span>{t('Total', 'মোট')}</span>
                  <span className="text-[var(--brand-primary)]">৳{total.toLocaleString()}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 bg-green-50 rounded-xl text-xs text-green-700">
                <span>🔒</span>
                <span>{t('Your payment is secure and encrypted', 'আপনার পেমেন্ট নিরাপদ এবং এনক্রিপ্টেড')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
