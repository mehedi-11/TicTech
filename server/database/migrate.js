import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { env } from '../src/config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const migrate = async () => {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = await fs.readFile(schemaPath, 'utf8');

  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${env.db.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    await connection.query(`USE \`${env.db.database}\`;`);
    await connection.query(schemaSql);

    // Ensure incremental columns exist on pre-existing tables
    const [phoneVerifiedCol] = await connection.query(
      `SHOW COLUMNS FROM users LIKE 'is_phone_verified'`
    );
    if (phoneVerifiedCol.length === 0) {
      await connection.query(
        `ALTER TABLE users ADD COLUMN is_phone_verified TINYINT(1) NOT NULL DEFAULT 0 AFTER role`
      );
    }

    const [tranIdCol] = await connection.query(
      `SHOW COLUMNS FROM orders LIKE 'payment_tran_id'`
    );
    if (tranIdCol.length === 0) {
      await connection.query(
        `ALTER TABLE orders
         ADD COLUMN payment_tran_id VARCHAR(100) NULL AFTER payment_status,
         ADD COLUMN payment_val_id VARCHAR(100) NULL AFTER payment_tran_id`
      );
    }

    const [warrantyTypeCol] = await connection.query(
      `SHOW COLUMNS FROM products LIKE 'warranty_type'`
    );
    if (warrantyTypeCol.length === 0) {
      await connection.query(
        `ALTER TABLE products
         ADD COLUMN warranty_type ENUM('official', 'unofficial', 'none') NOT NULL DEFAULT 'official' AFTER warranty_months,
         ADD COLUMN condition_type ENUM('new', 'used', 'refurbished') NOT NULL DEFAULT 'new' AFTER warranty_type,
         ADD COLUMN preorder_release_date DATE NULL AFTER status,
         MODIFY COLUMN status ENUM('draft', 'active', 'inactive', 'out_of_stock', 'pre_order') NOT NULL DEFAULT 'active'`
      );
    }

    const [payProviderCol] = await connection.query(
      `SHOW COLUMNS FROM orders LIKE 'payment_provider'`
    );
    if (payProviderCol.length === 0) {
      await connection.query(
        `ALTER TABLE orders
         MODIFY COLUMN payment_method ENUM('cod', 'sslcommerz', 'manual') NOT NULL DEFAULT 'cod',
         ADD COLUMN payment_provider VARCHAR(80) NULL AFTER payment_status,
         ADD COLUMN payment_sender_number VARCHAR(30) NULL AFTER payment_provider,
         ADD COLUMN payment_trx_id VARCHAR(100) NULL AFTER payment_sender_number`
      );
    }

    const [courierCol] = await connection.query(
      `SHOW COLUMNS FROM orders LIKE 'courier_name'`
    );
    if (courierCol.length === 0) {
      await connection.query(
        `ALTER TABLE orders
         ADD COLUMN courier_name VARCHAR(60) NULL AFTER payment_val_id,
         ADD COLUMN courier_tracking_code VARCHAR(100) NULL AFTER courier_name`
      );
    }

    console.log(`Migration completed successfully on database "${env.db.database}".`);
  } finally {
    await connection.end();
  }
};

migrate().catch((error) => {
  console.error('Migration failed:', error.message);
  process.exit(1);
});
