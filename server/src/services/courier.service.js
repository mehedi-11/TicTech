import crypto from 'node:crypto';

/**
 * Mock Courier Dispatch service for Bangladesh couriers (Steadfast, Pathao, RedX).
 * Replace with live Steadfast / Pathao / RedX API calls when merchant keys are ready.
 */
export const dispatchToCourier = async ({ order, courierName, trackingCode }) => {
  const prefix = courierName.slice(0, 3).toUpperCase();
  const generatedCode =
    trackingCode?.trim() ||
    `${prefix}-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  console.log(
    `[MOCK COURIER] Dispatched Order ${order.order_number} via ${courierName} | Tracking: ${generatedCode} | To: ${order.shipping_phone}`
  );

  return {
    courierName,
    trackingCode: generatedCode,
  };
};
