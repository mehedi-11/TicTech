import { z } from 'zod';

export const addCartItemSchema = z.object({
  productId: z.coerce.number().int().positive(),
  variantId: z.coerce.number().int().positive().nullable().optional(),
  quantity: z.coerce.number().int().min(1).max(99).default(1),
});

export const updateCartItemSchema = z.object({
  quantity: z.coerce.number().int().min(1).max(99),
});

export const mergeCartSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.coerce.number().int().positive(),
        variantId: z.coerce.number().int().positive().nullable().optional(),
        quantity: z.coerce.number().int().min(1).max(99),
      })
    )
    .max(100),
});

export const validateCouponSchema = z.object({
  code: z.string().trim().min(1, 'Coupon code is required').max(50),
  subtotal: z.coerce.number().min(0),
});

export const toggleWishlistSchema = z.object({
  productId: z.coerce.number().int().positive(),
});
