import { Router } from 'express';
import {
  cancelOrder,
  downloadInvoice,
  getOrderDetails,
  listMyOrders,
  placeOrder,
  reorderOrder,
  trackOrder,
} from '../controllers/order.controller.js';
import { authRequired } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { placeOrderSchema } from '../validators/checkout.validator.js';

const router = Router();

// Public guest order tracking
router.get('/track', trackOrder);

router.use(authRequired);

router.get('/', listMyOrders);
router.post('/', validate(placeOrderSchema), placeOrder);
router.get('/:orderNumber', getOrderDetails);
router.get('/:orderNumber/invoice', downloadInvoice);
router.post('/:orderNumber/cancel', cancelOrder);
router.post('/:orderNumber/reorder', reorderOrder);

export default router;
