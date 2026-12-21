import { env } from '../config/env.js';

const getBaseUrl = () =>
  env.sslcommerz.isLive
    ? 'https://securepay.sslcommerz.com'
    : 'https://sandbox.sslcommerz.com';

export const initiateSslcommerzPayment = async ({ order, user, tranId }) => {
  if (!env.sslcommerz.storeId || !env.sslcommerz.storePassword) {
    const err = new Error('SSLCommerz store credentials are not configured');
    err.statusCode = 500;
    throw err;
  }

  const params = new URLSearchParams({
    store_id: env.sslcommerz.storeId,
    store_passwd: env.sslcommerz.storePassword,
    total_amount: String(Number(order.total).toFixed(2)),
    currency: 'BDT',
    tran_id: tranId,
    success_url: `${env.serverUrl}/api/payment/sslcommerz/success`,
    fail_url: `${env.serverUrl}/api/payment/sslcommerz/fail`,
    cancel_url: `${env.serverUrl}/api/payment/sslcommerz/cancel`,
    ipn_url: `${env.serverUrl}/api/payment/sslcommerz/ipn`,
    shipping_method: 'Courier',
    product_name: `TicTech Order ${order.order_number}`,
    product_category: 'Electronics',
    product_profile: 'physical-goods',
    cus_name: order.shipping_name || user.name,
    cus_email: user.email,
    cus_add1: order.shipping_address,
    cus_city: order.shipping_district,
    cus_state: order.shipping_division,
    cus_postcode: order.shipping_postal_code || '1000',
    cus_country: 'Bangladesh',
    cus_phone: order.shipping_phone,
    ship_name: order.shipping_name,
    ship_add1: order.shipping_address,
    ship_city: order.shipping_district,
    ship_state: order.shipping_division,
    ship_postcode: order.shipping_postal_code || '1000',
    ship_country: 'Bangladesh',
  });

  const response = await fetch(`${getBaseUrl()}/gwprocess/v4/api.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });

  const data = await response.json();
  if (data.status !== 'SUCCESS' || !data.GatewayPageURL) {
    const err = new Error(data.failedreason || 'Failed to initiate SSLCommerz session');
    err.statusCode = 502;
    throw err;
  }

  return data;
};

export const validateSslcommerzPayment = async (valId) => {
  const url = new URL(`${getBaseUrl()}/validator/api/validationserverAPI.php`);
  url.searchParams.set('val_id', valId);
  url.searchParams.set('store_id', env.sslcommerz.storeId);
  url.searchParams.set('store_passwd', env.sslcommerz.storePassword);
  url.searchParams.set('v', '1');
  url.searchParams.set('format', 'json');

  const response = await fetch(url.toString());
  return response.json();
};
