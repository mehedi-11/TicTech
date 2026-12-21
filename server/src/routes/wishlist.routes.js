import { Router } from 'express';
import {
  deleteWishlistItem,
  listWishlist,
  toggleWishlist,
} from '../controllers/wishlist.controller.js';
import { authRequired } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { toggleWishlistSchema } from '../validators/cart.validator.js';

const router = Router();

router.use(authRequired);

router.get('/', listWishlist);
router.post('/toggle', validate(toggleWishlistSchema), toggleWishlist);
router.delete('/:productId', deleteWishlistItem);

export default router;
