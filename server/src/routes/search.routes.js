import { Router } from 'express';
import { searchSuggestions } from '../controllers/search.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import { searchSuggestionsQuerySchema } from '../validators/product.validator.js';

const router = Router();
router.get('/suggestions', validate(searchSuggestionsQuerySchema, 'query'), searchSuggestions);

export default router;
