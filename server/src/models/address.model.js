import { pool } from '../config/db.js';

export const getUserAddresses = async (userId) => {
  const [rows] = await pool.query(
    `SELECT id, user_id, full_name, phone, division, district, upazila,
            street_address, postal_code, is_default, created_at
     FROM addresses
     WHERE user_id = ?
     ORDER BY is_default DESC, id DESC`,
    [userId]
  );
  return rows;
};

export const findAddressByIdForUser = async (addressId, userId, connection = pool) => {
  const [rows] = await connection.query(
    `SELECT * FROM addresses WHERE id = ? AND user_id = ? LIMIT 1`,
    [addressId, userId]
  );
  return rows[0] || null;
};

export const createAddress = async (
  userId,
  { fullName, phone, division, district, upazila, streetAddress, postalCode, isDefault },
  connection = pool
) => {
  if (isDefault) {
    await connection.query('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [userId]);
  }

  const [result] = await connection.query(
    `INSERT INTO addresses
      (user_id, full_name, phone, division, district, upazila, street_address, postal_code, is_default)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      fullName,
      phone,
      division,
      district,
      upazila,
      streetAddress,
      postalCode || null,
      isDefault ? 1 : 0,
    ]
  );

  const [rows] = await connection.query('SELECT * FROM addresses WHERE id = ? LIMIT 1', [
    result.insertId,
  ]);
  return rows[0];
};

export const deleteAddressForUser = async (addressId, userId) => {
  const [result] = await pool.query(
    'DELETE FROM addresses WHERE id = ? AND user_id = ?',
    [addressId, userId]
  );
  return result.affectedRows > 0;
};

export const updateAddressForUser = async (
  addressId,
  userId,
  { fullName, phone, division, district, upazila, streetAddress, postalCode, isDefault }
) => {
  const existing = await findAddressByIdForUser(addressId, userId);
  if (!existing) return null;

  if (isDefault) {
    await pool.query('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [userId]);
  }

  await pool.query(
    `UPDATE addresses
     SET full_name = ?, phone = ?, division = ?, district = ?, upazila = ?,
         street_address = ?, postal_code = ?, is_default = ?
     WHERE id = ? AND user_id = ?`,
    [
      fullName,
      phone,
      division,
      district,
      upazila,
      streetAddress,
      postalCode || null,
      isDefault ? 1 : 0,
      addressId,
      userId,
    ]
  );

  return findAddressByIdForUser(addressId, userId);
};

export const setDefaultAddressForUser = async (addressId, userId) => {
  const existing = await findAddressByIdForUser(addressId, userId);
  if (!existing) return null;

  await pool.query('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [userId]);
  await pool.query('UPDATE addresses SET is_default = 1 WHERE id = ? AND user_id = ?', [
    addressId,
    userId,
  ]);
  return findAddressByIdForUser(addressId, userId);
};
