// src/app/invoices/[orderId]/page.tsx
import { redirect, notFound } from 'next/navigation';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';
import { generateInvoiceHTML } from '@/lib/pdf/invoice';
import type { Order } from '@/types';

export default async function InvoicePage({ params }: { params: { orderId: string } }) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: order } = await createAdminClient()
    .from('orders')
    .select('*, items:order_items(*)')
    .eq('id', params.orderId)
    .eq('user_id', user.id)
    .single();

  if (!order) notFound();

  const { data: invoice } = await createAdminClient()
    .from('invoices').select('invoice_number').eq('order_id', params.orderId).single();

  const invoiceNumber = invoice?.invoice_number ?? `INV-${order.order_number}`;
  const html = generateInvoiceHTML(order as Order, invoiceNumber);

  // If PDF exists, redirect to it
  if (invoice?.pdf_url) {
    redirect(invoice.pdf_url);
  }

  // Serve HTML invoice (browser can print as PDF)
  return (
    <div
      dangerouslySetInnerHTML={{ __html: html }}
      style={{ background: 'white', minHeight: '100vh' }}
    />
  );
}
