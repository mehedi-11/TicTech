import { Router } from 'express';
import { getCategories } from '../controllers/category.controller.js';
import { cachePublic } from '../middleware/cache.middleware.js';

const router = Router();
router.get('/', cachePublic(120), getCategories);

export default router;
