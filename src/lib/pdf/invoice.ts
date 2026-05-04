// src/lib/pdf/invoice.ts
import type { Order } from '@/types';

export function generateInvoiceHTML(order: Order, invoiceNumber: string): string {
  const items = order.items ?? [];
  const addr  = order.shipping_address;
  const date  = new Date(order.created_at).toLocaleDateString('en-BD', {
    year: 'numeric', month: 'long', day: 'numeric',
  });

  const itemsHTML = items.map(item => `
    <tr>
      <td style="padding:10px 8px;border-bottom:1px solid #f0f0f0;">
        <div style="font-weight:600;font-size:13px;">${item.product_name}</div>
        ${item.variant_info?.size || item.variant_info?.color
          ? `<div style="color:#888;font-size:11px;">${[item.variant_info.color, item.variant_info.size].filter(Boolean).join(' / ')}</div>`
          : ''}
      </td>
      <td style="padding:10px 8px;border-bottom:1px solid #f0f0f0;text-align:center;font-size:13px;">${item.quantity}</td>
      <td style="padding:10px 8px;border-bottom:1px solid #f0f0f0;text-align:right;font-size:13px;">৳${item.unit_price.toLocaleString()}</td>
      <td style="padding:10px 8px;border-bottom:1px solid #f0f0f0;text-align:right;font-weight:600;font-size:13px;">৳${item.total_price.toLocaleString()}</td>
    </tr>
  `).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Invoice ${invoiceNumber}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #1a1a18; background: #fff; padding: 40px; font-size: 14px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; }
    .brand { font-size: 28px; font-weight: 900; letter-spacing: -1px; }
    .brand span { color: #FD4DA1; }
    .invoice-meta { text-align: right; }
    .invoice-title { font-size: 22px; font-weight: 700; color: #FD4DA1; }
    .invoice-meta p { color: #888; font-size: 12px; margin-top: 4px; }
    .divider { height: 2px; background: linear-gradient(90deg, #FD4DA1, #F5B940); margin: 24px 0; border-radius: 2px; }
    .addresses { display: flex; gap: 48px; margin-bottom: 32px; }
    .address-block h4 { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #888; margin-bottom: 8px; }
    .address-block p { font-size: 13px; line-height: 1.7; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    thead th { background: #1a1a18; color: white; padding: 12px 8px; text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
    thead th:last-child, thead th:nth-last-child(-n+2) { text-align: right; }
    .totals { margin-left: auto; width: 280px; }
    .totals-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; }
    .totals-row.total { font-weight: 800; font-size: 16px; border-top: 2px solid #1a1a18; margin-top: 8px; padding-top: 12px; }
    .totals-row.discount { color: #16a34a; }
    .footer { margin-top: 48px; padding-top: 24px; border-top: 1px solid #f0f0f0; text-align: center; color: #888; font-size: 12px; line-height: 1.8; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 11px; font-weight: 600; }
    .badge-paid { background: #f0fdf4; color: #16a34a; }
    .badge-pending { background: #fffbeb; color: #d97706; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Shop<span>SeeMe</span></div>
      <p style="color:#888;font-size:12px;margin-top:4px;">The Fashion Destination of Bangladesh</p>
      <p style="color:#888;font-size:12px;">support@shopsee.me · +880-1700-000000</p>
    </div>
    <div class="invoice-meta">
      <div class="invoice-title">INVOICE</div>
      <p><strong>#${invoiceNumber}</strong></p>
      <p>Order: ${order.order_number}</p>
      <p>Date: ${date}</p>
      <p style="margin-top:8px;">
        <span class="badge ${order.payment_status === 'paid' ? 'badge-paid' : 'badge-pending'}">
          ${order.payment_status.toUpperCase()}
        </span>
      </p>
    </div>
  </div>

  <div class="divider"></div>

  <div class="addresses">
    <div class="address-block">
      <h4>Billed / Shipped To</h4>
      <p><strong>${addr.recipient_name}</strong></p>
      <p>${addr.phone}</p>
      <p>${addr.address_line1}${addr.address_line2 ? ', ' + addr.address_line2 : ''}</p>
      <p>${addr.city}, ${addr.district}</p>
      <p>${addr.division}, ${addr.country}</p>
    </div>
    <div class="address-block">
      <h4>Payment Method</h4>
      <p><strong>${order.payment_method === 'cod' ? 'Cash on Delivery' : order.payment_method.toUpperCase()}</strong></p>
      ${order.payment_ref ? `<p>Ref: ${order.payment_ref}</p>` : ''}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:50%">Product</th>
        <th style="text-align:center">Qty</th>
        <th style="text-align:right">Unit Price</th>
        <th style="text-align:right">Total</th>
      </tr>
    </thead>
    <tbody>
      ${itemsHTML}
    </tbody>
  </table>

  <div class="totals">
    <div class="totals-row">
      <span>Subtotal</span>
      <span>৳${order.subtotal.toLocaleString()}</span>
    </div>
    ${order.discount_amount > 0 ? `
    <div class="totals-row discount">
      <span>Discount${order.coupon_code ? ` (${order.coupon_code})` : ''}</span>
      <span>-৳${order.discount_amount.toLocaleString()}</span>
    </div>` : ''}
    <div class="totals-row">
      <span>Shipping</span>
      <span>${order.shipping_fee === 0 ? 'Free' : `৳${order.shipping_fee.toLocaleString()}`}</span>
    </div>
    <div class="totals-row">
      <span>VAT (15%)</span>
      <span>৳${order.tax_amount.toLocaleString()}</span>
    </div>
    <div class="totals-row total">
      <span>TOTAL</span>
      <span style="color:#FD4DA1;">৳${order.total_amount.toLocaleString()}</span>
    </div>
  </div>

  <div class="footer">
    <p>Thank you for shopping with ShopSeeMe! 🛍️</p>
    <p>For returns & queries: support@shopsee.me | +880-1700-000000</p>
    <p style="margin-top:8px;color:#bbb;">This is a computer-generated invoice and does not require a signature.</p>
    <p style="color:#bbb;">ShopSeeMe · Dhaka, Bangladesh · TIN: 000-000-0000</p>
  </div>
</body>
</html>`;
}

// API route to generate + serve PDF invoice
// src/app/api/invoices/[orderId]/route.ts
export async function generateAndUploadInvoice(order: Order, invoiceNumber: string, adminClient: any): Promise<string | null> {
  try {
    const html = generateInvoiceHTML(order, invoiceNumber);

    // In production, use Puppeteer / @sparticuz/chromium or html-pdf-node
    // For Vercel, use a lightweight option like jsPDF + html2canvas or
    // an external service like PDFShift / WeasyPrint API
    // Below is the implementation using puppeteer-core + @sparticuz/chromium

    let chromium: any, puppeteer: any;
    try {
      chromium = require('@sparticuz/chromium');
      puppeteer = require('puppeteer-core');
    } catch {
      // Fallback: store HTML as "PDF" URL (replace with real PDF service)
      console.warn('Puppeteer not available, storing HTML invoice');
      return null;
    }

    const browser = await puppeteer.launch({
      args: chromium.args,
      defaultViewport: chromium.defaultViewport,
      executablePath: await chromium.executablePath(),
      headless: chromium.headless,
    });

    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true, margin: { top: '0', right: '0', bottom: '0', left: '0' } });
    await browser.close();

    // Upload to Supabase Storage
    const fileName = `invoices/${invoiceNumber}.pdf`;
    const { data, error } = await adminClient.storage
      .from('documents')
      .upload(fileName, pdfBuffer, { contentType: 'application/pdf', upsert: true });

    if (error) { console.error('PDF upload error:', error); return null; }

    const { data: { publicUrl } } = adminClient.storage.from('documents').getPublicUrl(fileName);
    return publicUrl;
  } catch (err) {
    console.error('Invoice generation error:', err);
    return null;
  }
}
