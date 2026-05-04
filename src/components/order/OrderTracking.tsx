'use client';

import React from 'react';
import type { Order, OrderStatus } from '@/types';

const ORDER_STEPS: { status: OrderStatus; label: string; labelBn: string; icon: string }[] = [
  { status: 'pending',           label: 'Order Placed',      labelBn: 'অর্ডার করা হয়েছে',    icon: '📋' },
  { status: 'confirmed',         label: 'Confirmed',         labelBn: 'নিশ্চিত হয়েছে',        icon: '✅' },
  { status: 'packed',            label: 'Packed',            labelBn: 'প্যাক করা হয়েছে',      icon: '📦' },
  { status: 'shipped',           label: 'Shipped',           labelBn: 'পাঠানো হয়েছে',         icon: '🚚' },
  { status: 'out_for_delivery',  label: 'Out for Delivery',  labelBn: 'ডেলিভারিতে আছে',      icon: '🛵' },
  { status: 'delivered',         label: 'Delivered',         labelBn: 'ডেলিভারি হয়েছে',       icon: '🎉' },
];

const CANCELLED_STEPS: { status: OrderStatus; label: string; labelBn: string; icon: string }[] = [
  { status: 'pending',    label: 'Order Placed',  labelBn: 'অর্ডার করা হয়েছে', icon: '📋' },
  { status: 'cancelled',  label: 'Cancelled',     labelBn: 'বাতিল হয়েছে',       icon: '❌' },
];

function getStepIndex(status: OrderStatus): number {
  if (status === 'cancelled' || status === 'returned') return -1;
  return ORDER_STEPS.findIndex(s => s.status === status);
}

interface OrderTrackingProps {
  order: Order;
  lang?: 'en' | 'bn';
}

export function OrderTracking({ order, lang = 'en' }: OrderTrackingProps) {
  const isCancelled = order.status === 'cancelled' || order.status === 'returned';
  const steps = isCancelled ? CANCELLED_STEPS : ORDER_STEPS;
  const currentIdx = isCancelled ? 1 : getStepIndex(order.status);

  return (
    <div className="space-y-8">
      {/* Status banner */}
      <div className={`rounded-2xl p-5 flex items-center gap-4 ${
        isCancelled
          ? 'bg-red-50 border border-red-100'
          : order.status === 'delivered'
          ? 'bg-green-50 border border-green-100'
          : 'bg-blue-50 border border-blue-100'
      }`}>
        <div className="text-4xl">{steps[currentIdx]?.icon ?? '📋'}</div>
        <div>
          <h3 className="font-semibold text-lg">
            {lang === 'bn' ? steps[currentIdx]?.labelBn : steps[currentIdx]?.label}
          </h3>
          <p className="text-sm text-[var(--brand-ink-muted)]">
            {lang === 'bn' ? `অর্ডার নং: ${order.order_number}` : `Order #${order.order_number}`}
          </p>
          {order.estimated_delivery && order.status !== 'delivered' && !isCancelled && (
            <p className="text-sm font-medium mt-1 text-[var(--brand-secondary)]">
              {lang === 'bn' ? 'আনুমানিক ডেলিভারি: ' : 'Estimated delivery: '}
              {new Date(order.estimated_delivery).toLocaleDateString(
                lang === 'bn' ? 'bn-BD' : 'en-BD',
                { weekday: 'long', month: 'long', day: 'numeric' }
              )}
            </p>
          )}
        </div>
      </div>

      {/* Progress timeline */}
      <div className="relative">
        {/* Connector line */}
        <div className="absolute left-6 top-8 bottom-8 w-0.5 bg-[var(--brand-border)]" />
        <div
          className={`absolute left-6 top-8 w-0.5 transition-all duration-1000 ease-out ${
            isCancelled ? 'bg-red-400' : 'bg-[var(--brand-secondary)]'
          }`}
          style={{
            height: currentIdx >= 0
              ? `${(currentIdx / Math.max(steps.length - 1, 1)) * 100}%`
              : '0%',
          }}
        />

        <div className="space-y-0">
          {steps.map((step, idx) => {
            const isDone = idx <= currentIdx;
            const isCurrent = idx === currentIdx;
            const statusTimestamp = getTimestampForStatus(order, step.status);

            return (
              <div key={step.status} className="relative flex items-start gap-5 py-4">
                {/* Circle */}
                <div className={`relative z-10 flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center text-xl shadow-sm transition-all duration-500 ${
                  isCurrent
                    ? 'bg-[var(--brand-secondary)] text-white shadow-lg ring-4 ring-[var(--brand-secondary)]/20 scale-110'
                    : isDone
                    ? 'bg-[var(--brand-secondary)] text-white'
                    : 'bg-white border-2 border-[var(--brand-border)] text-[var(--brand-ink-faint)] grayscale'
                }`}>
                  {step.icon}
                  {isCurrent && (
                    <span className="absolute inset-0 rounded-full animate-ping bg-[var(--brand-secondary)]/30" />
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 pt-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className={`font-semibold ${
                      isDone ? 'text-[var(--brand-ink)]' : 'text-[var(--brand-ink-faint)]'
                    }`}>
                      {lang === 'bn' ? step.labelBn : step.label}
                    </p>
                    {statusTimestamp && (
                      <p className="text-xs text-[var(--brand-ink-faint)] flex-shrink-0">
                        {new Date(statusTimestamp).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-BD', {
                          month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                        })}
                      </p>
                    )}
                  </div>

                  {isCurrent && step.status === 'shipped' && order.tracking_number && (
                    <div className="mt-2 p-3 bg-white rounded-xl border border-[var(--brand-border)] inline-flex items-center gap-3">
                      <svg className="w-4 h-4 text-[var(--brand-secondary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                      <div>
                        <p className="text-xs text-[var(--brand-ink-muted)]">
                          {lang === 'bn' ? 'ট্র্যাকিং নম্বর' : 'Tracking Number'}
                        </p>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-mono font-bold">{order.tracking_number}</p>
                          {order.tracking_url && (
                            <a
                              href={order.tracking_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-[var(--brand-primary)] hover:underline"
                            >
                              {lang === 'bn' ? 'ট্র্যাক করুন' : 'Track'}
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Order items summary */}
      {order.items && order.items.length > 0 && (
        <div className="card p-5 space-y-4">
          <h4 className="font-semibold">
            {lang === 'bn' ? 'অর্ডার করা পণ্য' : 'Items in Order'}
          </h4>
          <div className="space-y-3">
            {order.items.map(item => (
              <div key={item.id} className="flex items-center gap-3">
                {item.image_url && (
                  <img
                    src={item.image_url}
                    alt={item.product_name}
                    className="w-14 h-16 rounded-lg object-cover bg-[var(--brand-border)] flex-shrink-0"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium line-clamp-1">{item.product_name}</p>
                  {(item.variant_info?.size || item.variant_info?.color) && (
                    <p className="text-xs text-[var(--brand-ink-muted)]">
                      {[item.variant_info.color, item.variant_info.size].filter(Boolean).join(' • ')}
                    </p>
                  )}
                  <p className="text-xs text-[var(--brand-ink-muted)]">
                    {lang === 'bn' ? 'পরিমাণ' : 'Qty'}: {item.quantity}
                  </p>
                </div>
                <p className="text-sm font-bold flex-shrink-0">
                  ৳{item.total_price.toLocaleString('en-BD')}
                </p>
              </div>
            ))}
          </div>

          {/* Price summary */}
          <div className="border-t border-[var(--brand-border)] pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-[var(--brand-ink-muted)]">
              <span>{lang === 'bn' ? 'সাবটোটাল' : 'Subtotal'}</span>
              <span>৳{order.subtotal.toLocaleString('en-BD')}</span>
            </div>
            {order.discount_amount > 0 && (
              <div className="flex justify-between text-green-600">
                <span>{lang === 'bn' ? 'ছাড়' : 'Discount'}</span>
                <span>-৳{order.discount_amount.toLocaleString('en-BD')}</span>
              </div>
            )}
            <div className="flex justify-between text-[var(--brand-ink-muted)]">
              <span>{lang === 'bn' ? 'ডেলিভারি' : 'Delivery'}</span>
              <span>{order.shipping_fee === 0 ? (lang === 'bn' ? 'বিনামূল্যে' : 'Free') : `৳${order.shipping_fee}`}</span>
            </div>
            <div className="flex justify-between text-[var(--brand-ink-muted)]">
              <span>{lang === 'bn' ? 'ভ্যাট' : 'VAT (15%)'}</span>
              <span>৳{order.tax_amount.toLocaleString('en-BD')}</span>
            </div>
            <div className="flex justify-between font-bold text-base border-t border-[var(--brand-border)] pt-2">
              <span>{lang === 'bn' ? 'মোট' : 'Total'}</span>
              <span className="text-[var(--brand-primary)]">৳{order.total_amount.toLocaleString('en-BD')}</span>
            </div>
          </div>

          {/* Payment method */}
          <div className="flex items-center gap-2 text-sm text-[var(--brand-ink-muted)]">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
            <span>
              {lang === 'bn' ? 'পেমেন্ট পদ্ধতি: ' : 'Payment: '}
              <strong className="text-[var(--brand-ink)]">
                {order.payment_method === 'cod'
                  ? (lang === 'bn' ? 'ক্যাশ অন ডেলিভারি' : 'Cash on Delivery')
                  : order.payment_method === 'sslcommerz'
                  ? 'SSLCommerz'
                  : order.payment_method}
              </strong>
            </span>
            <span className={`badge ml-auto ${
              order.payment_status === 'paid' ? 'bg-green-50 text-green-700' :
              order.payment_status === 'failed' ? 'badge-sale' :
              'bg-yellow-50 text-yellow-700'
            }`}>
              {order.payment_status}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

function getTimestampForStatus(order: Order, status: OrderStatus): string | null {
  switch (status) {
    case 'pending':          return order.created_at;
    case 'confirmed':        return order.confirmed_at;
    case 'packed':           return order.packed_at;
    case 'shipped':          return order.shipped_at;
    case 'out_for_delivery': return order.shipped_at; // approximate
    case 'delivered':        return order.delivered_at;
    case 'cancelled':        return order.cancelled_at;
    default:                 return null;
  }
}
