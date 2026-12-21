import { Router } from 'express';
import {
  addAddress,
  editAddress,
  listAddresses,
  makeDefaultAddress,
  removeAddress,
} from '../controllers/address.controller.js';
import { authRequired } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { createAddressSchema } from '../validators/checkout.validator.js';

const router = Router();
router.use(authRequired);

router.get('/', listAddresses);
router.post('/', validate(createAddressSchema), addAddress);
router.put('/:id', validate(createAddressSchema), editAddress);
router.patch('/:id/default', makeDefaultAddress);
router.delete('/:id', removeAddress);

export default router;
