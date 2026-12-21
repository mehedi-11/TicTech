import { pool } from '../config/db.js';

export const createOtpCode = async ({ phone, code, purpose, expiresAt }) => {
  // Invalidate any previous unused OTPs for the same phone & purpose
  await pool.query(
    'UPDATE otp_codes SET is_used = 1 WHERE phone = ? AND purpose = ? AND is_used = 0',
    [phone, purpose]
  );

  const [result] = await pool.query(
    `INSERT INTO otp_codes (phone, code, purpose, expires_at)
     VALUES (?, ?, ?, ?)`,
    [phone, code, purpose, expiresAt]
  );

  return result.insertId;
};

export const findValidOtpCode = async ({ phone, code, purpose }) => {
  const [rows] = await pool.query(
    `SELECT * FROM otp_codes
     WHERE phone = ? AND code = ? AND purpose = ? AND is_used = 0 AND expires_at > NOW()
     ORDER BY id DESC
     LIMIT 1`,
    [phone, code, purpose]
  );
  return rows[0] || null;
};

export const markOtpCodeUsed = async (id) => {
  await pool.query('UPDATE otp_codes SET is_used = 1 WHERE id = ?', [id]);
};
