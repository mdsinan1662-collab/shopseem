// src/lib/sslcommerz/index.ts
import type { SSLCommerzPayload, SSLCommerzResponse } from '@/types';

const SSLCOMMERZ_BASE_URL = process.env.NODE_ENV === 'production'
  ? 'https://securepay.sslcommerz.com'
  : 'https://sandbox.sslcommerz.com';

const STORE_ID = process.env.SSLCOMMERZ_STORE_ID!;
const STORE_PASSWD = process.env.SSLCOMMERZ_STORE_PASSWD!;

export interface InitPaymentParams {
  order_id: string;
  amount: number;
  customer: {
    name: string;
    email: string;
    phone: string;
    address: string;
    city: string;
  };
  shipping: {
    name: string;
    address: string;
    city: string;
  };
  product_name: string;
  product_category: string;
  base_url: string;
}

export interface PaymentInitResult {
  success: boolean;
  payment_url?: string;
  session_key?: string;
  error?: string;
}

export async function initSSLCommerzPayment(params: InitPaymentParams): Promise<PaymentInitResult> {
  const payload: SSLCommerzPayload = {
    store_id: STORE_ID,
    store_passwd: STORE_PASSWD,
    total_amount: params.amount,
    currency: 'BDT',
    tran_id: params.order_id,
    success_url: `${params.base_url}/api/payment/success`,
    fail_url: `${params.base_url}/api/payment/fail`,
    cancel_url: `${params.base_url}/api/payment/cancel`,
    ipn_url: `${params.base_url}/api/payment/ipn`,
    cus_name: params.customer.name,
    cus_email: params.customer.email,
    cus_phone: params.customer.phone,
    cus_add1: params.customer.address,
    cus_city: params.customer.city,
    cus_country: 'Bangladesh',
    shipping_method: 'YES',
    product_name: params.product_name,
    product_category: params.product_category,
    product_profile: 'physical-goods',
    ship_name: params.shipping.name,
    ship_add1: params.shipping.address,
    ship_city: params.shipping.city,
    ship_country: 'Bangladesh',
    value_a: params.order_id,
  };

  try {
    const formData = new URLSearchParams();
    Object.entries(payload).forEach(([key, value]) => {
      if (value !== undefined) formData.append(key, String(value));
    });

    const response = await fetch(
      `${SSLCOMMERZ_BASE_URL}/gwprocess/v4/api.php`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData.toString(),
      }
    );

    const data = await response.json();

    if (data.status === 'SUCCESS') {
      return {
        success: true,
        payment_url: data.GatewayPageURL,
        session_key: data.sessionkey,
      };
    }

    return { success: false, error: data.failedreason || 'Payment initiation failed' };
  } catch (error) {
    console.error('SSLCommerz init error:', error);
    return { success: false, error: 'Failed to connect to payment gateway' };
  }
}

export async function validateSSLCommerzTransaction(val_id: string): Promise<{
  valid: boolean;
  data?: SSLCommerzResponse;
  error?: string;
}> {
  try {
    const url = new URL(`${SSLCOMMERZ_BASE_URL}/validator/api/validationserverAPI.php`);
    url.searchParams.set('val_id', val_id);
    url.searchParams.set('store_id', STORE_ID);
    url.searchParams.set('store_passwd', STORE_PASSWD);
    url.searchParams.set('format', 'json');
    url.searchParams.set('v', '1');

    const response = await fetch(url.toString());
    const data = await response.json();

    if (data.status === 'VALID' || data.status === 'VALIDATED') {
      return { valid: true, data };
    }

    return { valid: false, error: 'Transaction validation failed' };
  } catch (error) {
    console.error('SSLCommerz validation error:', error);
    return { valid: false, error: 'Validation request failed' };
  }
}

export function verifyIPNHash(postData: Record<string, string>): boolean {
  // SSLCommerz IPN verification
  const { verify_sign, verify_key } = postData;
  if (!verify_sign || !verify_key) return false;

  const keys = verify_key.split(',');
  const sortedKeys = keys.sort();
  
  let hashString = '';
  for (const key of sortedKeys) {
    hashString += `${key}=${postData[key]}&`;
  }
  hashString += `store_passwd=${md5(STORE_PASSWD)}`;

  const crypto = require('crypto');
  const computedHash = crypto.createHash('md5').update(hashString).digest('hex');
  
  return computedHash === verify_sign;
}

function md5(str: string): string {
  const crypto = require('crypto');
  return crypto.createHash('md5').update(str).digest('hex');
}
