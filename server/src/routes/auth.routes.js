import { Router } from 'express';
import {
  changePassword,
  forgotPassword,
  getCurrentUser,
  login,
  logout,
  register,
  resetPassword,
  sendOtp,
  updateProfile,
  verifyOtp,
} from '../controllers/auth.controller.js';
import { authRequired } from '../middleware/auth.middleware.js';
import { authLimiter } from '../middleware/rateLimit.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  sendOtpSchema,
  updateProfileSchema,
  verifyOtpSchema,
} from '../validators/auth.validator.js';

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/logout', logout);
router.get('/me', authRequired, getCurrentUser);
router.put('/profile', authRequired, validate(updateProfileSchema), updateProfile);
router.put('/change-password', authRequired, validate(changePasswordSchema), changePassword);
router.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), resetPassword);

// Phone OTP verification endpoints
router.post('/otp/send', authLimiter, validate(sendOtpSchema), sendOtp);
router.post('/otp/verify', authLimiter, validate(verifyOtpSchema), verifyOtp);

export default router;
