import { pool } from '../config/db.js';

const SAFE_USER_COLUMNS =
  'id, name, email, phone, role, is_phone_verified, is_active, created_at, updated_at';

export const findUserById = async (id) => {
  const [rows] = await pool.query(
    `SELECT ${SAFE_USER_COLUMNS} FROM users WHERE id = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
};

export const findUserWithPasswordById = async (id) => {
  const [rows] = await pool.query(
    'SELECT * FROM users WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] || null;
};

export const findUserByEmail = async (email) => {
  const [rows] = await pool.query(
    'SELECT * FROM users WHERE email = ? LIMIT 1',
    [email]
  );
  return rows[0] || null;
};

export const findUserByPhone = async (phone) => {
  const [rows] = await pool.query(
    'SELECT * FROM users WHERE phone = ? LIMIT 1',
    [phone]
  );
  return rows[0] || null;
};

export const findUserByEmailOrPhone = async (identifier) => {
  const [rows] = await pool.query(
    'SELECT * FROM users WHERE email = ? OR phone = ? LIMIT 1',
    [identifier, identifier]
  );
  return rows[0] || null;
};

export const createUser = async ({ name, email, phone, passwordHash, role = 'customer' }) => {
  const [result] = await pool.query(
    `INSERT INTO users (name, email, phone, password_hash, role)
     VALUES (?, ?, ?, ?, ?)`,
    [name, email, phone || null, passwordHash, role]
  );
  return findUserById(result.insertId);
};

export const updateUserProfile = async (id, { name, phone }) => {
  await pool.query(
    `UPDATE users
     SET name = COALESCE(?, name),
         phone = COALESCE(?, phone)
     WHERE id = ?`,
    [name ?? null, phone ?? null, id]
  );
  return findUserById(id);
};

export const updateUserPassword = async (id, passwordHash) => {
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, id]);
};

export const markUserPhoneVerified = async (phone) => {
  await pool.query('UPDATE users SET is_phone_verified = 1 WHERE phone = ?', [phone]);
};
