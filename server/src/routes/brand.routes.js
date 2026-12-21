import { Router } from 'express';
import { getBrands } from '../controllers/brand.controller.js';
import { cachePublic } from '../middleware/cache.middleware.js';

const router = Router();
router.get('/', cachePublic(120), getBrands);

export default router;
