import { z } from 'zod';

// Bangladeshi mobile number format: 01[3-9]XXXXXXXX (11 digits)
export const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;

export const bdPhoneSchema = z
  .string()
  .trim()
  .regex(BD_PHONE_REGEX, 'Invalid Bangladeshi phone number (expected 01XXXXXXXXX)');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().toLowerCase().email('Invalid email address'),
  phone: bdPhoneSchema,
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(100),
});

export const loginSchema = z
  .object({
    identifier: z.string().trim().optional(),
    email: z.string().trim().optional(),
    phone: z.string().trim().optional(),
    password: z.string().min(1, 'Password is required'),
  })
  .superRefine((data, ctx) => {
    const raw = data.identifier || data.email || data.phone;
    if (!raw) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['identifier'],
        message: 'Email or Bangladeshi phone number (01XXXXXXXXX) is required',
      });
      return;
    }

    const isEmail = z.string().email().safeParse(raw).success;
    const isPhone = BD_PHONE_REGEX.test(raw);
    if (!isEmail && !isPhone) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['identifier'],
        message: 'Enter a valid email or Bangladeshi phone number (01XXXXXXXXX)',
      });
    }
  });

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120).optional(),
    phone: bdPhoneSchema.optional(),
  })
  .refine((data) => data.name !== undefined || data.phone !== undefined, {
    message: 'At least one field (name or phone) must be provided',
  });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(6, 'New password must be at least 6 characters')
    .max(100),
});

export const forgotPasswordSchema = z.object({
  identifier: z.string().trim().min(1, 'Email or Bangladeshi phone number is required'),
});

export const resetPasswordSchema = z.object({
  phone: bdPhoneSchema,
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be a 6-digit code'),
  newPassword: z
    .string()
    .min(6, 'New password must be at least 6 characters')
    .max(100),
});

export const sendOtpSchema = z.object({
  phone: bdPhoneSchema,
  purpose: z.enum(['phone_verification', 'password_reset']).default('phone_verification'),
});

export const verifyOtpSchema = z.object({
  phone: bdPhoneSchema,
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be a 6-digit code'),
  purpose: z.enum(['phone_verification', 'password_reset']).default('phone_verification'),
});
