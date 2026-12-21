import { z } from 'zod';

export const adminProductSchema = z.object({
  name: z.string().trim().min(2).max(255),
  slug: z.string().trim().min(2).max(255),
  description: z.string().trim().optional().default(''),
  price: z.coerce.number().positive(),
  discount_price: z.coerce.number().positive().nullable().optional(),
  stock: z.coerce.number().int().min(0).default(0),
  sku: z.string().trim().min(2).max(100),
  brand_id: z.coerce.number().int().positive(),
  category_id: z.coerce.number().int().positive(),
  warranty_months: z.coerce.number().int().min(0).default(12),
  warranty_type: z.enum(['official', 'unofficial', 'none']).default('official'),
  condition_type: z.enum(['new', 'used', 'refurbished']).default('new'),
  is_featured: z.boolean().optional().default(false),
  status: z.enum(['draft', 'active', 'inactive', 'out_of_stock', 'pre_order']).default('active'),
  preorder_release_date: z.string().nullable().optional(),
  images: z
    .array(
      z.object({
        image_url: z.string().trim().min(1),
        alt_text: z.string().trim().optional().default(''),
        is_primary: z.boolean().optional().default(false),
      })
    )
    .optional()
    .default([]),
  specs: z
    .array(
      z.object({
        spec_key: z.string().trim().min(1).max(100),
        spec_value: z.string().trim().min(1).max(255),
      })
    )
    .optional()
    .default([]),
  variants: z
    .array(
      z.object({
        color: z.string().trim().max(60).optional().default(''),
        storage: z.string().trim().max(60).optional().default(''),
        sku: z.string().trim().min(1).max(100),
        price: z.coerce.number().positive(),
        stock: z.coerce.number().int().min(0).default(0),
      })
    )
    .optional()
    .default([]),
});

export const adminStockSchema = z.object({
  stock: z.coerce.number().int().min(0),
});

export const adminCategorySchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(150),
  parent_id: z.coerce.number().int().positive().nullable().optional(),
  description: z.string().trim().optional().default(''),
  image_url: z.string().trim().optional().default(''),
  is_active: z.boolean().optional().default(true),
  sort_order: z.coerce.number().int().default(0),
});

export const adminBrandSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(150),
  logo_url: z.string().trim().optional().default(''),
  description: z.string().trim().optional().default(''),
  is_active: z.boolean().optional().default(true),
});

export const adminBannerSchema = z.object({
  title: z.string().trim().min(2).max(180),
  subtitle: z.string().trim().optional().default(''),
  image_url: z.string().trim().min(1),
  link_url: z.string().trim().optional().default(''),
  position: z.enum(['hero', 'promo', 'category']).default('hero'),
  sort_order: z.coerce.number().int().default(0),
  is_active: z.boolean().optional().default(true),
});

export const adminCouponSchema = z.object({
  code: z.string().trim().min(2).max(50).transform((s) => s.toUpperCase()),
  discount_type: z.enum(['percentage', 'fixed']).default('percentage'),
  discount_value: z.coerce.number().positive(),
  min_order_amount: z.coerce.number().min(0).default(0),
  max_discount_amount: z.coerce.number().positive().nullable().optional(),
  usage_limit: z.coerce.number().int().positive().nullable().optional(),
  starts_at: z.string().nullable().optional(),
  expires_at: z.string().nullable().optional(),
  is_active: z.boolean().optional().default(true),
});

export const adminOrderStatusSchema = z.object({
  status: z.enum([
    'pending',
    'confirmed',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
    'returned',
  ]),
  payment_status: z.enum(['pending', 'paid', 'failed', 'refunded']).optional(),
});

export const adminCustomerStatusSchema = z.object({
  is_active: z.boolean(),
});

export const adminSettingsSchema = z.object({
  settings: z.record(z.string(), z.string()),
});

export const adminPaymentMethodSchema = z.object({
  provider_name: z.string().trim().min(2, 'Provider name is required').max(80),
  account_number: z.string().trim().min(4, 'Account number is required').max(80),
  account_type: z.string().trim().min(2).max(40).default('Personal'),
  instructions: z.string().trim().max(1000).optional().default(''),
  is_active: z.boolean().optional().default(true),
  sort_order: z.coerce.number().int().default(0),
});

export const adminCourierDispatchSchema = z.object({
  courier_name: z.enum(['Steadfast', 'Pathao', 'RedX']),
  tracking_code: z.string().trim().max(100).optional().default(''),
});

export const adminAnswerQuestionSchema = z.object({
  answer: z.string().trim().min(2, 'Answer is required').max(2000),
});

export const adminCsvImportSchema = z.object({
  csvText: z.string().trim().min(10, 'CSV content is required'),
});
