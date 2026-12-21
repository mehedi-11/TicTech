import { Router } from 'express';
import { getHomePageData } from '../controllers/home.controller.js';
import { cachePublic } from '../middleware/cache.middleware.js';

const router = Router();
router.get('/', cachePublic(60), getHomePageData);

export default router;
