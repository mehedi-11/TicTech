import { pool } from '../config/db.js';

export const getAllBdLocations = async () => {
  const [rows] = await pool.query(
    `SELECT id, division, district, upazila, shipping_fee
     FROM bd_locations
     ORDER BY division ASC, district ASC, upazila ASC`
  );
  return rows;
};

export const getDeliveryFeeSettings = async (connection = pool) => {
  const [rows] = await connection.query(
    `SELECT setting_key, setting_value
     FROM settings
     WHERE setting_key IN ('delivery_fee_inside_dhaka', 'delivery_fee_outside_dhaka')`
  );

  const map = new Map(rows.map((r) => [r.setting_key, Number(r.setting_value)]));
  return {
    insideDhaka: map.get('delivery_fee_inside_dhaka') ?? 60,
    outsideDhaka: map.get('delivery_fee_outside_dhaka') ?? 120,
  };
};

export const computeShippingFee = async (district, connection = pool) => {
  const fees = await getDeliveryFeeSettings(connection);
  const normalized = (district || '').trim().toLowerCase();
  return normalized === 'dhaka' ? fees.insideDhaka : fees.outsideDhaka;
};
