import {
  calculateCouponDiscount,
  findValidCouponByCode,
} from '../models/coupon.model.js';

export const validateCoupon = async (req, res, next) => {
  try {
    const { code, subtotal } = req.body;
    const coupon = await findValidCouponByCode(code);

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: 'Invalid or expired coupon code',
      });
    }

    const result = calculateCouponDiscount(coupon, subtotal);
    if (!result.valid) {
      return res.status(400).json({
        success: false,
        message: result.message,
      });
    }

    return res.status(200).json({
      success: true,
      coupon: {
        code: coupon.code,
        discount_type: coupon.discount_type,
        discount_value: Number(coupon.discount_value),
        max_discount_amount: coupon.max_discount_amount
          ? Number(coupon.max_discount_amount)
          : null,
      },
      discountAmount: result.discountAmount,
    });
  } catch (error) {
    return next(error);
  }
};
