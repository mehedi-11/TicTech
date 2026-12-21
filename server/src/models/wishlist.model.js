import { pool } from '../config/db.js';

export const getUserWishlist = async (userId) => {
  const [rows] = await pool.query(
    `SELECT p.id, p.name, p.slug, p.price, p.discount_price,
            COALESCE(p.discount_price, p.price) AS effective_price,
            p.stock, p.sku, p.warranty_months, p.is_featured, p.status,
            b.id AS brand_id, b.name AS brand_name, b.slug AS brand_slug,
            c.id AS category_id, c.name AS category_name, c.slug AS category_slug,
            (SELECT pi.image_url FROM product_images pi
             WHERE pi.product_id = p.id
             ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS primary_image,
            COALESCE(ROUND(AVG(r.rating), 1), 0) AS avg_rating,
            COUNT(DISTINCT r.id) AS review_count,
            w.created_at AS wishlisted_at
     FROM wishlists w
     INNER JOIN products p ON p.id = w.product_id
     INNER JOIN brands b ON b.id = p.brand_id
     INNER JOIN categories c ON c.id = p.category_id
     LEFT JOIN reviews r ON r.product_id = p.id
     WHERE w.user_id = ? AND p.status = 'active'
     GROUP BY p.id, w.created_at
     ORDER BY w.created_at DESC`,
    [userId]
  );
  return rows;
};

export const toggleWishlistItem = async (userId, productId) => {
  const [existing] = await pool.query(
    'SELECT id FROM wishlists WHERE user_id = ? AND product_id = ? LIMIT 1',
    [userId, productId]
  );

  if (existing.length > 0) {
    await pool.query('DELETE FROM wishlists WHERE id = ?', [existing[0].id]);
    return { added: false };
  }

  await pool.query(
    'INSERT INTO wishlists (user_id, product_id) VALUES (?, ?)',
    [userId, productId]
  );
  return { added: true };
};

export const removeWishlistItem = async (userId, productId) => {
  const [result] = await pool.query(
    'DELETE FROM wishlists WHERE user_id = ? AND product_id = ?',
    [userId, productId]
  );
  return result.affectedRows > 0;
};
