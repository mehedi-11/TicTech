import { pool } from '../config/db.js';

export const getActiveBanners = async () => {
  const [rows] = await pool.query(
    `SELECT id, title, subtitle, image_url, link_url, position, sort_order
     FROM banners
     WHERE is_active = 1
     ORDER BY sort_order ASC, id DESC`
  );
  return rows;
};
