import { z } from 'zod';
import { pool } from '../config/db.js';
import { findProductIdBySlug } from '../models/review.model.js';
import { BD_PHONE_REGEX } from '../validators/auth.validator.js';

const notifySchema = z.object({
  contactValue: z
    .string()
    .trim()
    .refine(
      (val) => z.string().email().safeParse(val).success || BD_PHONE_REGEX.test(val),
      'Enter a valid email or Bangladeshi phone number (01XXXXXXXXX)'
    ),
  alertType: z.enum(['back_in_stock', 'price_drop']).default('back_in_stock'),
});

const questionSchema = z.object({
  question: z.string().trim().min(5, 'Question must be at least 5 characters').max(1000),
});

export const subscribeStockAlert = async (req, res, next) => {
  try {
    const product = await findProductIdBySlug(req.params.slug);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const parsed = notifySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid contact',
      });
    }

    await pool.query(
      `INSERT INTO stock_alerts (product_id, contact_value, alert_type)
       VALUES (?, ?, ?)`,
      [product.id, parsed.data.contactValue, parsed.data.alertType]
    );

    return res.status(201).json({
      success: true,
      message: 'We will notify you when this product is available!',
    });
  } catch (error) {
    return next(error);
  }
};

export const listProductQuestions = async (req, res, next) => {
  try {
    const product = await findProductIdBySlug(req.params.slug);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const [questions] = await pool.query(
      `SELECT pq.id, pq.question, pq.answer, pq.answered_at, pq.created_at,
              u.name AS user_name
       FROM product_questions pq
       INNER JOIN users u ON u.id = pq.user_id
       WHERE pq.product_id = ?
       ORDER BY pq.created_at DESC`,
      [product.id]
    );

    return res.status(200).json({ success: true, questions });
  } catch (error) {
    return next(error);
  }
};

export const askProductQuestion = async (req, res, next) => {
  try {
    const product = await findProductIdBySlug(req.params.slug);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const parsed = questionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid question',
      });
    }

    const [resInsert] = await pool.query(
      `INSERT INTO product_questions (product_id, user_id, question)
       VALUES (?, ?, ?)`,
      [product.id, req.user.id, parsed.data.question]
    );

    const [[created]] = await pool.query(
      `SELECT pq.id, pq.question, pq.answer, pq.answered_at, pq.created_at,
              u.name AS user_name
       FROM product_questions pq
       INNER JOIN users u ON u.id = pq.user_id
       WHERE pq.id = ? LIMIT 1`,
      [resInsert.insertId]
    );

    return res.status(201).json({
      success: true,
      message: 'Question submitted',
      question: created,
    });
  } catch (error) {
    return next(error);
  }
};
