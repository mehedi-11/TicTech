import { pool } from '../config/db.js';

export const findValidCouponByCode = async (code) => {
  const [rows] = await pool.query(
    `SELECT * FROM coupons
     WHERE code = ?
       AND is_active = 1
       AND (starts_at IS NULL OR starts_at <= NOW())
       AND (expires_at IS NULL OR expires_at >= NOW())
     LIMIT 1`,
    [code.toUpperCase()]
  );
  return rows[0] || null;
};

export const calculateCouponDiscount = (coupon, subtotal) => {
  const numericSubtotal = Number(subtotal) || 0;
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
    return { valid: false, message: 'Coupon usage limit has been reached' };
  }
  if (numericSubtotal < Number(coupon.min_order_amount)) {
    return {
      valid: false,
      message: `Minimum order amount of BDT ${Math.round(Number(coupon.min_order_amount)).toLocaleString('en-US')} required`,
    };
  }

  let discount = 0;
  if (coupon.discount_type === 'percentage') {
    discount = (numericSubtotal * Number(coupon.discount_value)) / 100;
    if (coupon.max_discount_amount !== null) {
      discount = Math.min(discount, Number(coupon.max_discount_amount));
    }
  } else {
    discount = Number(coupon.discount_value);
  }

  discount = Math.min(Math.round(discount), numericSubtotal);
  return { valid: true, discountAmount: discount };
};
