import { pool } from '../config/db.js';

export const getAllBrandsWithCounts = async () => {
  const [rows] = await pool.query(
    `SELECT b.id, b.name, b.slug, b.logo_url, b.description,
            COUNT(p.id) AS product_count
     FROM brands b
     LEFT JOIN products p ON p.brand_id = b.id AND p.status = 'active'
     WHERE b.is_active = 1
     GROUP BY b.id
     ORDER BY b.name ASC`
  );
  return rows;
};
