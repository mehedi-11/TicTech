/**
 * Mock SMS service for development.
 * Replace this implementation with a real Bangladesh SMS gateway
 * (e.g., SSL Wireless, BulkSMSBD, GreenWeb) in production.
 */
export const sendOtpSms = async ({ phone, code, purpose }) => {
  console.log(`[MOCK SMS] To: ${phone} | Purpose: ${purpose} | OTP: ${code}`);
  return {
    delivered: true,
    provider: 'mock-sms',
    phone,
  };
};

/**
 * Mock Order Confirmation notification (SMS + Email).
 * Replace with real SMS gateway and Nodemailer/Resend in production.
 */
export const sendOrderConfirmationNotification = async ({ order, userEmail }) => {
  const formattedTotal = `BDT ${Math.round(Number(order.total)).toLocaleString('en-US')}`;
  console.log(
    `[MOCK SMS] To: ${order.shipping_phone} | TicTech Order Confirmed: ${order.order_number} | Total: ${formattedTotal} (${order.payment_method.toUpperCase()})`
  );
  if (userEmail) {
    console.log(
      `[MOCK EMAIL] To: ${userEmail} | Subject: Order Confirmed #${order.order_number} | Total: ${formattedTotal}`
    );
  }
  return { delivered: true };
};
