import { Router } from 'express';
import { validateCoupon } from '../controllers/coupon.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import { validateCouponSchema } from '../validators/cart.validator.js';

const router = Router();

router.post('/validate', validate(validateCouponSchema), validateCoupon);

export default router;
