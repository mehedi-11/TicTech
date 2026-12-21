import { z } from 'zod';
import { bdPhoneSchema } from './auth.validator.js';

export const createAddressSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  phone: bdPhoneSchema,
  division: z.string().trim().min(2, 'Division is required').max(80),
  district: z.string().trim().min(2, 'District is required').max(80),
  upazila: z.string().trim().min(2, 'Upazila/Thana is required').max(100),
  streetAddress: z.string().trim().min(5, 'Street address is required').max(255),
  postalCode: z.string().trim().max(20).optional().default(''),
  isDefault: z.boolean().optional().default(false),
});

export const placeOrderSchema = z
  .object({
    addressId: z.coerce.number().int().positive().optional(),
    shippingAddress: createAddressSchema.optional(),
    saveAddress: z.boolean().optional().default(false),
    paymentMethod: z.enum(['cod', 'sslcommerz', 'manual']).default('cod'),
    manualPayment: z
      .object({
        providerName: z.string().trim().min(2).max(80),
        senderNumber: z.string().trim().min(4).max(30),
        trxId: z.string().trim().min(3).max(100),
      })
      .optional(),
    couponCode: z.string().trim().max(50).optional().default(''),
    notes: z.string().trim().max(500).optional().default(''),
  })
  .refine((data) => Boolean(data.addressId || data.shippingAddress), {
    message: 'Either a saved addressId or shippingAddress is required',
  })
  .refine(
    (data) => data.paymentMethod !== 'manual' || Boolean(data.manualPayment),
    {
      message: 'Sender number and Transaction ID are required for manual payment',
      path: ['manualPayment'],
    }
  );

export const initSslcommerzSchema = z.object({
  orderNumber: z.string().trim().min(1, 'Order number is required'),
});
