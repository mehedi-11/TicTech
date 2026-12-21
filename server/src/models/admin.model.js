import { pool } from '../config/db.js';

export const getDashboardStats = async () => {
  const [[salesRow]] = await pool.query(
    `SELECT COALESCE(SUM(total), 0) AS totalSales
     FROM orders
     WHERE status NOT IN ('cancelled', 'returned')`
  );

  const [[todayRow]] = await pool.query(
    `SELECT COUNT(*) AS ordersToday
     FROM orders
     WHERE DATE(created_at) = CURDATE()`
  );

  const [[pendingRow]] = await pool.query(
    `SELECT COUNT(*) AS pendingOrders
     FROM orders
     WHERE status = 'pending'`
  );

  const [lowStockProducts] = await pool.query(
    `SELECT p.id, p.name, p.slug, p.sku, p.stock, p.price, b.name AS brand_name
     FROM products p
     INNER JOIN brands b ON b.id = p.brand_id
     WHERE p.stock <= 10 AND p.status = 'active'
     ORDER BY p.stock ASC, p.id ASC
     LIMIT 10`
  );

  const [revenueRows] = await pool.query(
    `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS date,
            COALESCE(SUM(total), 0) AS revenue,
            COUNT(*) AS orders
     FROM orders
     WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)
       AND status NOT IN ('cancelled', 'returned')
     GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
     ORDER BY date ASC`
  );

  // Fill missing days for the last 30 days
  const revMap = new Map(
    revenueRows.map((r) => [r.date, { revenue: Number(r.revenue), orders: Number(r.orders) }])
  );
  const revenueLast30Days = [];
  for (let i = 29; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const found = revMap.get(key) || { revenue: 0, orders: 0 };
    revenueLast30Days.push({ date: key, ...found });
  }

  const [topSellingProducts] = await pool.query(
    `SELECT p.id, p.name, p.slug, p.sku, p.price, p.stock,
            COALESCE(SUM(oi.quantity), 0) AS units_sold,
            COALESCE(SUM(oi.total_price), 0) AS total_revenue
     FROM order_items oi
     INNER JOIN orders o ON o.id = oi.order_id AND o.status NOT IN ('cancelled', 'returned')
     INNER JOIN products p ON p.id = oi.product_id
     GROUP BY p.id
     ORDER BY units_sold DESC, total_revenue DESC
     LIMIT 5`
  );

  return {
    totalSales: Number(salesRow.totalSales) || 0,
    ordersToday: Number(todayRow.ordersToday) || 0,
    pendingOrders: Number(pendingRow.pendingOrders) || 0,
    lowStockCount: lowStockProducts.length,
    lowStockProducts,
    revenueLast30Days,
    topSellingProducts,
  };
};

export const listAdminProducts = async ({ page = 1, limit = 15, search = '' }) => {
  const offset = (page - 1) * limit;
  const where = [];
  const params = [];

  if (search) {
    const like = `%${search}%`;
    where.push('(p.name LIKE ? OR p.sku LIKE ? OR b.name LIKE ?)');
    params.push(like, like, like);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT p.*, b.name AS brand_name, c.name AS category_name,
            (SELECT pi.image_url FROM product_images pi
             WHERE pi.product_id = p.id
             ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS primary_image
     FROM products p
     INNER JOIN brands b ON b.id = p.brand_id
     INNER JOIN categories c ON c.id = p.category_id
     ${whereSql}
     ORDER BY p.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM products p
     INNER JOIN brands b ON b.id = p.brand_id
     ${whereSql}`,
    params
  );

  const total = Number(countRow.total) || 0;
  return {
    products: rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
};

export const getAdminProductById = async (id) => {
  const [[product]] = await pool.query('SELECT * FROM products WHERE id = ? LIMIT 1', [id]);
  if (!product) return null;

  const [images] = await pool.query(
    'SELECT * FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC',
    [id]
  );
  const [specs] = await pool.query(
    'SELECT * FROM product_specs WHERE product_id = ? ORDER BY sort_order ASC',
    [id]
  );
  const [variants] = await pool.query(
    'SELECT * FROM product_variants WHERE product_id = ? ORDER BY id ASC',
    [id]
  );

  return { product, images, specs, variants };
};

export const createAdminProduct = async (payload) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [res] = await connection.query(
      `INSERT INTO products
        (name, slug, description, price, discount_price, stock, sku, brand_id, category_id, warranty_months, warranty_type, condition_type, is_featured, status, preorder_release_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        payload.name,
        payload.slug,
        payload.description || null,
        payload.price,
        payload.discount_price ?? null,
        payload.stock,
        payload.sku,
        payload.brand_id,
        payload.category_id,
        payload.warranty_months,
        payload.warranty_type || 'official',
        payload.condition_type || 'new',
        payload.is_featured ? 1 : 0,
        payload.status,
        payload.preorder_release_date || null,
      ]
    );
    const productId = res.insertId;

    for (let i = 0; i < payload.images.length; i += 1) {
      const img = payload.images[i];
      await connection.query(
        `INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order)
         VALUES (?, ?, ?, ?, ?)`,
        [productId, img.image_url, img.alt_text || payload.name, img.is_primary || i === 0 ? 1 : 0, i + 1]
      );
    }

    for (let i = 0; i < payload.specs.length; i += 1) {
      const spec = payload.specs[i];
      await connection.query(
        `INSERT INTO product_specs (product_id, spec_key, spec_value, sort_order)
         VALUES (?, ?, ?, ?)`,
        [productId, spec.spec_key, spec.spec_value, i + 1]
      );
    }

    for (const v of payload.variants) {
      await connection.query(
        `INSERT INTO product_variants (product_id, color, storage, sku, price, stock)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [productId, v.color || null, v.storage || null, v.sku, v.price, v.stock]
      );
    }

    await connection.commit();
    return getAdminProductById(productId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const updateAdminProduct = async (id, payload) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    await connection.query(
      `UPDATE products
       SET name = ?, slug = ?, description = ?, price = ?, discount_price = ?, stock = ?,
           sku = ?, brand_id = ?, category_id = ?, warranty_months = ?, warranty_type = ?, condition_type = ?, is_featured = ?, status = ?, preorder_release_date = ?
       WHERE id = ?`,
      [
        payload.name,
        payload.slug,
        payload.description || null,
        payload.price,
        payload.discount_price ?? null,
        payload.stock,
        payload.sku,
        payload.brand_id,
        payload.category_id,
        payload.warranty_months,
        payload.warranty_type || 'official',
        payload.condition_type || 'new',
        payload.is_featured ? 1 : 0,
        payload.status,
        payload.preorder_release_date || null,
        id,
      ]
    );

    await connection.query('DELETE FROM product_images WHERE product_id = ?', [id]);
    for (let i = 0; i < payload.images.length; i += 1) {
      const img = payload.images[i];
      await connection.query(
        `INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order)
         VALUES (?, ?, ?, ?, ?)`,
        [id, img.image_url, img.alt_text || payload.name, img.is_primary || i === 0 ? 1 : 0, i + 1]
      );
    }

    await connection.query('DELETE FROM product_specs WHERE product_id = ?', [id]);
    for (let i = 0; i < payload.specs.length; i += 1) {
      const spec = payload.specs[i];
      await connection.query(
        `INSERT INTO product_specs (product_id, spec_key, spec_value, sort_order)
         VALUES (?, ?, ?, ?)`,
        [id, spec.spec_key, spec.spec_value, i + 1]
      );
    }

    await connection.query('DELETE FROM product_variants WHERE product_id = ?', [id]);
    for (const v of payload.variants) {
      await connection.query(
        `INSERT INTO product_variants (product_id, color, storage, sku, price, stock)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id, v.color || null, v.storage || null, v.sku, v.price, v.stock]
      );
    }

    await connection.commit();
    return getAdminProductById(id);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const listAdminOrders = async ({ page = 1, limit = 15, status = '', search = '' }) => {
  const offset = (page - 1) * limit;
  const where = [];
  const params = [];

  if (status) {
    where.push('o.status = ?');
    params.push(status);
  }
  if (search) {
    const like = `%${search}%`;
    where.push('(o.order_number LIKE ? OR o.shipping_name LIKE ? OR o.shipping_phone LIKE ?)');
    params.push(like, like, like);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [orders] = await pool.query(
    `SELECT o.*, u.email AS customer_email,
            (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
     FROM orders o
     INNER JOIN users u ON u.id = o.user_id
     ${whereSql}
     ORDER BY o.created_at DESC, o.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM orders o ${whereSql}`,
    params
  );

  const total = Number(countRow.total) || 0;
  return {
    orders,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
};

export const getAdminOrderByNumber = async (orderNumber) => {
  const [[order]] = await pool.query(
    `SELECT o.*, u.name AS customer_name, u.email AS customer_email
     FROM orders o
     INNER JOIN users u ON u.id = o.user_id
     WHERE o.order_number = ? LIMIT 1`,
    [orderNumber]
  );
  if (!order) return null;

  const [items] = await pool.query(
    'SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC',
    [order.id]
  );
  return { order, items };
};
