import { pool } from '../config/db.js';

export const findProductIdBySlug = async (slug) => {
  const [rows] = await pool.query(
    'SELECT id, name, slug FROM products WHERE slug = ? LIMIT 1',
    [slug]
  );
  return rows[0] || null;
};

export const findUserReviewForProduct = async (userId, productId) => {
  const [rows] = await pool.query(
    'SELECT id FROM reviews WHERE user_id = ? AND product_id = ? LIMIT 1',
    [userId, productId]
  );
  return rows[0] || null;
};

export const hasUserPurchasedProduct = async (userId, productId) => {
  const [rows] = await pool.query(
    `SELECT oi.id
     FROM order_items oi
     INNER JOIN orders o ON o.id = oi.order_id
     WHERE o.user_id = ? AND oi.product_id = ? AND o.status = 'delivered'
     LIMIT 1`,
    [userId, productId]
  );
  return rows.length > 0;
};

export const createReview = async ({ userId, productId, rating, comment, isVerifiedPurchase }) => {
  const [result] = await pool.query(
    `INSERT INTO reviews (user_id, product_id, rating, comment, is_verified_purchase)
     VALUES (?, ?, ?, ?, ?)`,
    [userId, productId, rating, comment, isVerifiedPurchase ? 1 : 0]
  );

  const [rows] = await pool.query(
    `SELECT r.id, r.rating, r.comment, r.is_verified_purchase, r.created_at,
            u.id AS user_id, u.name AS user_name
     FROM reviews r
     INNER JOIN users u ON u.id = r.user_id
     WHERE r.id = ? LIMIT 1`,
    [result.insertId]
  );
  return rows[0];
};

export const getProductReviews = async (productId, { page = 1, limit = 10 }) => {
  const offset = (page - 1) * limit;

  const [rows] = await pool.query(
    `SELECT r.id, r.rating, r.comment, r.is_verified_purchase, r.created_at,
            u.id AS user_id, u.name AS user_name
     FROM reviews r
     INNER JOIN users u ON u.id = r.user_id
     WHERE r.product_id = ?
     ORDER BY r.created_at DESC
     LIMIT ? OFFSET ?`,
    [productId, limit, offset]
  );

  const [[countRow]] = await pool.query(
    'SELECT COUNT(*) AS total FROM reviews WHERE product_id = ?',
    [productId]
  );

  return {
    reviews: rows,
    pagination: {
      page,
      limit,
      total: countRow.total,
      totalPages: Math.ceil(countRow.total / limit) || 1,
    },
  };
};

export const getProductReviewsSummary = async (productId) => {
  const [[agg]] = await pool.query(
    `SELECT
       COUNT(*) AS total_reviews,
       COALESCE(ROUND(AVG(rating), 1), 0) AS avg_rating,
       SUM(CASE WHEN rating = 5 THEN 1 ELSE 0 END) AS star_5,
       SUM(CASE WHEN rating = 4 THEN 1 ELSE 0 END) AS star_4,
       SUM(CASE WHEN rating = 3 THEN 1 ELSE 0 END) AS star_3,
       SUM(CASE WHEN rating = 2 THEN 1 ELSE 0 END) AS star_2,
       SUM(CASE WHEN rating = 1 THEN 1 ELSE 0 END) AS star_1
     FROM reviews
     WHERE product_id = ?`,
    [productId]
  );

  return {
    totalReviews: Number(agg.total_reviews) || 0,
    avgRating: Number(agg.avg_rating) || 0,
    breakdown: {
      5: Number(agg.star_5) || 0,
      4: Number(agg.star_4) || 0,
      3: Number(agg.star_3) || 0,
      2: Number(agg.star_2) || 0,
      1: Number(agg.star_1) || 0,
    },
  };
};
