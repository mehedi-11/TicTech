import { Router } from 'express';
import {
  addCartItem,
  clearCart,
  deleteCartItem,
  getCart,
  mergeGuestCart,
  updateCartItem,
} from '../controllers/cart.controller.js';
import { authRequired } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  addCartItemSchema,
  mergeCartSchema,
  updateCartItemSchema,
} from '../validators/cart.validator.js';

const router = Router();

router.use(authRequired);

router.get('/', getCart);
router.post('/items', validate(addCartItemSchema), addCartItem);
router.put('/items/:itemId', validate(updateCartItemSchema), updateCartItem);
router.delete('/items/:itemId', deleteCartItem);
router.delete('/', clearCart);
router.post('/merge', validate(mergeCartSchema), mergeGuestCart);

export default router;
