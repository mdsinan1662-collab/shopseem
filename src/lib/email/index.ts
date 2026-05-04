// src/lib/email/index.ts
// Email service using Resend (https://resend.com)
// Install: npm install resend

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
}

async function sendEmail(payload: EmailPayload): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn('RESEND_API_KEY not set — email skipped');
    return false;
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `${process.env.EMAIL_FROM_NAME ?? 'ShopSeeMe'} <${process.env.EMAIL_FROM ?? 'noreply@shopsee.me'}>`,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
      }),
    });
    return res.ok;
  } catch (err) {
    console.error('Email send error:', err);
    return false;
  }
}

// ─── Order confirmation email ─────────────────────────────────────────────────
export async function sendOrderConfirmationEmail(params: {
  to: string;
  order_number: string;
  order_id: string;
  customer_name: string;
  total_amount: number;
  payment_method: string;
  items: Array<{ name: string; quantity: number; price: number }>;
}) {
  const itemsHTML = params.items.map(i =>
    `<tr>
      <td style="padding:10px 0;border-bottom:1px solid #f5f5f5">${i.name}</td>
      <td style="padding:10px 0;border-bottom:1px solid #f5f5f5;text-align:center">${i.quantity}</td>
      <td style="padding:10px 0;border-bottom:1px solid #f5f5f5;text-align:right">৳${i.price.toLocaleString()}</td>
    </tr>`
  ).join('');

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://shopsee.me';

  return sendEmail({
    to: params.to,
    subject: `Order Confirmed — ${params.order_number} | ShopSeeMe`,
    html: `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#FAFAF7;font-family:'Helvetica Neue',Arial,sans-serif">
<div style="max-width:580px;margin:40px auto;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 4px 30px rgba(0,0,0,0.06)">
  <!-- Header -->
  <div style="background:linear-gradient(135deg,#1A1A18,#2a1010);padding:32px 40px;text-align:center">
    <h1 style="margin:0;color:#fff;font-size:28px;font-weight:900;letter-spacing:-1px">
      Shop<span style="color:#F5B940">SeeMe</span>
    </h1>
    <p style="color:rgba(255,255,255,0.6);margin:8px 0 0;font-size:13px">Bangladesh's Fashion Destination</p>
  </div>
  <!-- Body -->
  <div style="padding:40px">
    <div style="text-align:center;margin-bottom:32px">
      <div style="font-size:48px;margin-bottom:12px">🎉</div>
      <h2 style="margin:0;font-size:22px;color:#1A1A18">Order Confirmed!</h2>
      <p style="color:#888;margin:8px 0 0">Hi ${params.customer_name}, your order is placed.</p>
    </div>
    <div style="background:#FAFAF7;border-radius:12px;padding:20px;margin-bottom:24px">
      <p style="margin:0 0 4px;font-size:12px;color:#aaa;text-transform:uppercase;letter-spacing:1px">Order Number</p>
      <p style="margin:0;font-size:20px;font-weight:800;font-family:monospace;color:#FD4DA1">${params.order_number}</p>
    </div>
    <table style="width:100%;border-collapse:collapse;margin-bottom:24px">
      <thead>
        <tr style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#aaa;border-bottom:2px solid #f5f5f5">
          <th style="padding:8px 0;text-align:left">Item</th>
          <th style="padding:8px 0;text-align:center">Qty</th>
          <th style="padding:8px 0;text-align:right">Price</th>
        </tr>
      </thead>
      <tbody>${itemsHTML}</tbody>
    </table>
    <div style="border-top:2px solid #1A1A18;padding-top:16px;display:flex;justify-content:space-between">
      <span style="font-weight:800;font-size:16px">Total</span>
      <span style="font-weight:800;font-size:16px;color:#FD4DA1">৳${params.total_amount.toLocaleString()}</span>
    </div>
    <p style="font-size:13px;color:#888;margin:8px 0 0">
      Payment: ${params.payment_method === 'cod' ? 'Cash on Delivery' : 'Online Payment'}
    </p>
    <div style="text-align:center;margin-top:32px">
      <a href="${baseUrl}/orders/${params.order_id}"
        style="display:inline-block;background:#FD4DA1;color:#fff;text-decoration:none;padding:14px 32px;border-radius:999px;font-weight:700;font-size:14px">
        Track My Order
      </a>
    </div>
  </div>
  <!-- Footer -->
  <div style="background:#f9f9f7;padding:24px 40px;text-align:center;border-top:1px solid #f0f0ee">
    <p style="margin:0;font-size:12px;color:#aaa">Need help? Contact us at support@shopsee.me</p>
    <p style="margin:4px 0 0;font-size:11px;color:#ccc">ShopSeeMe · Dhaka, Bangladesh</p>
  </div>
</div>
</body>
</html>`,
  });
}

// ─── Restock alert email ──────────────────────────────────────────────────────
export async function sendRestockAlertEmail(params: {
  to: string;
  product_name: string;
  product_slug: string;
  variant_info?: string;
}) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://shopsee.me';
  return sendEmail({
    to: params.to,
    subject: `Back in Stock: ${params.product_name} | ShopSeeMe`,
    html: `
<!DOCTYPE html><html><body style="margin:0;padding:0;background:#FAFAF7;font-family:Arial,sans-serif">
<div style="max-width:500px;margin:40px auto;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.06)">
  <div style="background:#1A1A18;padding:24px;text-align:center">
    <h2 style="margin:0;color:#fff;font-size:22px;font-weight:900">Shop<span style="color:#F5B940">SeeMe</span></h2>
  </div>
  <div style="padding:40px;text-align:center">
    <div style="font-size:48px;margin-bottom:16px">🎉</div>
    <h2 style="color:#1A1A18;margin:0 0 8px">Back in Stock!</h2>
    <p style="color:#888;margin:0 0 24px">
      <strong>${params.product_name}</strong>${params.variant_info ? ` (${params.variant_info})` : ''} is back!
    </p>
    <a href="${baseUrl}/products/${params.product_slug}"
      style="display:inline-block;background:#FD4DA1;color:#fff;text-decoration:none;padding:14px 32px;border-radius:999px;font-weight:700;font-size:14px">
      Shop Now Before It's Gone
    </a>
    <p style="color:#ccc;font-size:11px;margin-top:24px">
      You requested this alert. <a href="${baseUrl}/api/restock?variant_id=&email=${encodeURIComponent(params.to)}" style="color:#ccc">Unsubscribe</a>
    </p>
  </div>
</div>
</body></html>`,
  });
}

// ─── Return status update email ───────────────────────────────────────────────
export async function sendReturnStatusEmail(params: {
  to: string;
  customer_name: string;
  order_number: string;
  return_status: string;
  refund_amount?: number;
}) {
  const statusMsg: Record<string, string> = {
    approved:  'Your return has been approved! We\'ll arrange a pickup shortly.',
    rejected:  'Unfortunately, your return request was not approved. Please contact support for details.',
    picked_up: 'We have received your returned item.',
    refunded:  `Your refund of ৳${params.refund_amount?.toLocaleString() ?? 0} has been processed.`,
  };

  return sendEmail({
    to: params.to,
    subject: `Return Update — Order ${params.order_number} | ShopSeeMe`,
    html: `
<!DOCTYPE html><html><body style="margin:0;background:#FAFAF7;font-family:Arial,sans-serif">
<div style="max-width:480px;margin:40px auto;background:#fff;border-radius:20px;padding:40px;box-shadow:0 4px 20px rgba(0,0,0,0.06)">
  <h2 style="font-size:22px;font-weight:900;margin:0 0 24px">Shop<span style="color:#FD4DA1">SeeMe</span></h2>
  <h3 style="color:#1A1A18">Return Update for Order ${params.order_number}</h3>
  <p style="color:#555">Hi ${params.customer_name},</p>
  <p style="color:#555">${statusMsg[params.return_status] ?? 'Your return status has been updated.'}</p>
  <p style="color:#aaa;font-size:12px;margin-top:32px">ShopSeeMe · support@shopsee.me</p>
</div></body></html>`,
  });
}
