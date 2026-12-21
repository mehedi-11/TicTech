import { Router } from 'express';
import {
  getManualPaymentMethods,
  initSslcommerz,
  sslcommerzCancel,
  sslcommerzFail,
  sslcommerzIpn,
  sslcommerzSuccess,
} from '../controllers/payment.controller.js';
import { authRequired } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { initSslcommerzSchema } from '../validators/checkout.validator.js';

const router = Router();

router.get('/manual-methods', getManualPaymentMethods);
router.post('/sslcommerz/init', authRequired, validate(initSslcommerzSchema), initSslcommerz);
router.post('/sslcommerz/success', sslcommerzSuccess);
router.post('/sslcommerz/fail', sslcommerzFail);
router.post('/sslcommerz/cancel', sslcommerzCancel);
router.post('/sslcommerz/ipn', sslcommerzIpn);

export default router;
