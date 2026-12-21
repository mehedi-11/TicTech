import { Router } from 'express';
import { getLocationsAndDeliveryFees } from '../controllers/location.controller.js';

const router = Router();
router.get('/', getLocationsAndDeliveryFees);

export default router;
