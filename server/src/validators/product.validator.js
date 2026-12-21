import { z } from 'zod';

export const listProductsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(12),
  search: z.string().trim().optional(),
  q: z.string().trim().optional(),
  category: z.string().trim().optional(),
  brand: z.string().trim().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  min_price: z.coerce.number().min(0).optional(),
  max_price: z.coerce.number().min(0).optional(),
  rating: z.coerce.number().min(1).max(5).optional(),
  inStock: z.enum(['true', 'false', '1', '0']).optional(),
  in_stock: z.enum(['true', 'false', '1', '0']).optional(),
  discount: z.enum(['true', 'false', '1', '0']).optional(),
  warranty: z.coerce.number().int().min(0).optional(),
  sort: z
    .enum(['newest', 'price_asc', 'price_desc', 'price', 'popularity', 'rating'])
    .default('newest'),
});

export const searchSuggestionsQuerySchema = z.object({
  q: z.string().trim().min(1, 'Query parameter q is required').max(100),
});

export const createReviewSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Rating must be between 1 and 5').max(5),
  comment: z.string().trim().max(2000).optional().default(''),
});

export const listReviewsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});
