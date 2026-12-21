import { Router } from 'express';
import {
  compareProducts,
  getProductDetails,
  getProducts,
} from '../controllers/product.controller.js';
import { addProductReview, listProductReviews } from '../controllers/review.controller.js';
import {
  askProductQuestion,
  listProductQuestions,
  subscribeStockAlert,
} from '../controllers/engagement.controller.js';
import { authRequired } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createReviewSchema,
  listProductsQuerySchema,
  listReviewsQuerySchema,
} from '../validators/product.validator.js';

const router = Router();

router.get('/', validate(listProductsQuerySchema, 'query'), getProducts);
router.get('/compare', compareProducts);
router.get('/:slug', getProductDetails);
router.get('/:slug/reviews', validate(listReviewsQuerySchema, 'query'), listProductReviews);
router.post('/:slug/reviews', authRequired, validate(createReviewSchema), addProductReview);
router.post('/:slug/notify', subscribeStockAlert);
router.get('/:slug/questions', listProductQuestions);
router.post('/:slug/questions', authRequired, askProductQuestion);

export default router;
