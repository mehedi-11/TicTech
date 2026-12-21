import { pool } from '../config/db.js';
import {
  createAdminProduct,
  getAdminOrderByNumber,
  getAdminProductById,
  getDashboardStats,
  listAdminOrders,
  listAdminProducts,
  updateAdminProduct,
} from '../models/admin.model.js';
import { streamOrderInvoicePdf } from '../services/invoice.service.js';
import { mapUploadedFiles } from '../services/upload.service.js';
import { dispatchToCourier } from '../services/courier.service.js';

// Dashboard
export const getDashboard = async (req, res, next) => {
  try {
    const stats = await getDashboardStats();
    return res.status(200).json({ success: true, ...stats });
  } catch (error) {
    return next(error);
  }
};

// Image Upload
export const uploadProductImages = (req, res) => {
  const files = mapUploadedFiles(req.files || []);
  return res.status(200).json({ success: true, files });
};

// Products
export const adminGetProducts = async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 15;
    const search = (req.query.search || '').trim();
    const data = await listAdminProducts({ page, limit, search });
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return next(error);
  }
};

export const adminGetProduct = async (req, res, next) => {
  try {
    const data = await getAdminProductById(Number(req.params.id));
    if (!data) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return next(error);
  }
};

export const adminCreateProduct = async (req, res, next) => {
  try {
    const created = await createAdminProduct(req.body);
    return res.status(201).json({ success: true, message: 'Product created', ...created });
  } catch (error) {
    return next(error);
  }
};

export const adminUpdateProduct = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await getAdminProductById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    const updated = await updateAdminProduct(id, req.body);
    return res.status(200).json({ success: true, message: 'Product updated', ...updated });
  } catch (error) {
    return next(error);
  }
};

export const adminUpdateStock = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [result] = await pool.query('UPDATE products SET stock = ? WHERE id = ?', [
      req.body.stock,
      id,
    ]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    return res.status(200).json({ success: true, message: 'Stock updated' });
  } catch (error) {
    return next(error);
  }
};

export const adminDeleteProduct = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    try {
      const [result] = await pool.query('DELETE FROM products WHERE id = ?', [id]);
      if (result.affectedRows === 0) {
        return res.status(404).json({ success: false, message: 'Product not found' });
      }
      return res.status(200).json({ success: true, message: 'Product deleted' });
    } catch {
      // If referenced by order_items, mark inactive instead
      await pool.query("UPDATE products SET status = 'inactive' WHERE id = ?", [id]);
      return res.status(200).json({
        success: true,
        message: 'Product has existing orders; marked inactive instead',
      });
    }
  } catch (error) {
    return next(error);
  }
};

// Categories CRUD
export const adminListCategories = async (req, res, next) => {
  try {
    const [categories] = await pool.query(
      'SELECT * FROM categories ORDER BY sort_order ASC, id ASC'
    );
    return res.status(200).json({ success: true, categories });
  } catch (error) {
    return next(error);
  }
};

export const adminCreateCategory = async (req, res, next) => {
  try {
    const { name, slug, parent_id, description, image_url, is_active, sort_order } = req.body;
    const [result] = await pool.query(
      `INSERT INTO categories (name, slug, parent_id, description, image_url, is_active, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, slug, parent_id || null, description || null, image_url || null, is_active ? 1 : 0, sort_order]
    );
    return res.status(201).json({ success: true, id: result.insertId, message: 'Category created' });
  } catch (error) {
    return next(error);
  }
};

export const adminUpdateCategory = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { name, slug, parent_id, description, image_url, is_active, sort_order } = req.body;
    await pool.query(
      `UPDATE categories
       SET name = ?, slug = ?, parent_id = ?, description = ?, image_url = ?, is_active = ?, sort_order = ?
       WHERE id = ?`,
      [name, slug, parent_id || null, description || null, image_url || null, is_active ? 1 : 0, sort_order, id]
    );
    return res.status(200).json({ success: true, message: 'Category updated' });
  } catch (error) {
    return next(error);
  }
};

export const adminDeleteCategory = async (req, res, next) => {
  try {
    await pool.query('DELETE FROM categories WHERE id = ?', [Number(req.params.id)]);
    return res.status(200).json({ success: true, message: 'Category deleted' });
  } catch (error) {
    return next(error);
  }
};

// Brands CRUD
export const adminListBrands = async (req, res, next) => {
  try {
    const [brands] = await pool.query('SELECT * FROM brands ORDER BY name ASC');
    return res.status(200).json({ success: true, brands });
  } catch (error) {
    return next(error);
  }
};

export const adminCreateBrand = async (req, res, next) => {
  try {
    const { name, slug, logo_url, description, is_active } = req.body;
    const [result] = await pool.query(
      `INSERT INTO brands (name, slug, logo_url, description, is_active)
       VALUES (?, ?, ?, ?, ?)`,
      [name, slug, logo_url || null, description || null, is_active ? 1 : 0]
    );
    return res.status(201).json({ success: true, id: result.insertId, message: 'Brand created' });
  } catch (error) {
    return next(error);
  }
};

export const adminUpdateBrand = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { name, slug, logo_url, description, is_active } = req.body;
    await pool.query(
      `UPDATE brands SET name = ?, slug = ?, logo_url = ?, description = ?, is_active = ? WHERE id = ?`,
      [name, slug, logo_url || null, description || null, is_active ? 1 : 0, id]
    );
    return res.status(200).json({ success: true, message: 'Brand updated' });
  } catch (error) {
    return next(error);
  }
};

export const adminDeleteBrand = async (req, res, next) => {
  try {
    await pool.query('DELETE FROM brands WHERE id = ?', [Number(req.params.id)]);
    return res.status(200).json({ success: true, message: 'Brand deleted' });
  } catch (error) {
    return next(error);
  }
};

// Banners CRUD
export const adminListBanners = async (req, res, next) => {
  try {
    const [banners] = await pool.query('SELECT * FROM banners ORDER BY sort_order ASC, id DESC');
    return res.status(200).json({ success: true, banners });
  } catch (error) {
    return next(error);
  }
};

export const adminCreateBanner = async (req, res, next) => {
  try {
    const { title, subtitle, image_url, link_url, position, sort_order, is_active } = req.body;
    const [result] = await pool.query(
      `INSERT INTO banners (title, subtitle, image_url, link_url, position, sort_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [title, subtitle || null, image_url, link_url || null, position, sort_order, is_active ? 1 : 0]
    );
    return res.status(201).json({ success: true, id: result.insertId, message: 'Banner created' });
  } catch (error) {
    return next(error);
  }
};

export const adminUpdateBanner = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { title, subtitle, image_url, link_url, position, sort_order, is_active } = req.body;
    await pool.query(
      `UPDATE banners SET title = ?, subtitle = ?, image_url = ?, link_url = ?, position = ?, sort_order = ?, is_active = ? WHERE id = ?`,
      [title, subtitle || null, image_url, link_url || null, position, sort_order, is_active ? 1 : 0, id]
    );
    return res.status(200).json({ success: true, message: 'Banner updated' });
  } catch (error) {
    return next(error);
  }
};

export const adminDeleteBanner = async (req, res, next) => {
  try {
    await pool.query('DELETE FROM banners WHERE id = ?', [Number(req.params.id)]);
    return res.status(200).json({ success: true, message: 'Banner deleted' });
  } catch (error) {
    return next(error);
  }
};

// Coupons CRUD
export const adminListCoupons = async (req, res, next) => {
  try {
    const [coupons] = await pool.query('SELECT * FROM coupons ORDER BY id DESC');
    return res.status(200).json({ success: true, coupons });
  } catch (error) {
    return next(error);
  }
};

export const adminCreateCoupon = async (req, res, next) => {
  try {
    const {
      code,
      discount_type,
      discount_value,
      min_order_amount,
      max_discount_amount,
      usage_limit,
      starts_at,
      expires_at,
      is_active,
    } = req.body;
    const [result] = await pool.query(
      `INSERT INTO coupons
        (code, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, starts_at, expires_at, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        code,
        discount_type,
        discount_value,
        min_order_amount,
        max_discount_amount ?? null,
        usage_limit ?? null,
        starts_at || null,
        expires_at || null,
        is_active ? 1 : 0,
      ]
    );
    return res.status(201).json({ success: true, id: result.insertId, message: 'Coupon created' });
  } catch (error) {
    return next(error);
  }
};

export const adminUpdateCoupon = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const {
      code,
      discount_type,
      discount_value,
      min_order_amount,
      max_discount_amount,
      usage_limit,
      starts_at,
      expires_at,
      is_active,
    } = req.body;
    await pool.query(
      `UPDATE coupons
       SET code = ?, discount_type = ?, discount_value = ?, min_order_amount = ?,
           max_discount_amount = ?, usage_limit = ?, starts_at = ?, expires_at = ?, is_active = ?
       WHERE id = ?`,
      [
        code,
        discount_type,
        discount_value,
        min_order_amount,
        max_discount_amount ?? null,
        usage_limit ?? null,
        starts_at || null,
        expires_at || null,
        is_active ? 1 : 0,
        id,
      ]
    );
    return res.status(200).json({ success: true, message: 'Coupon updated' });
  } catch (error) {
    return next(error);
  }
};

export const adminDeleteCoupon = async (req, res, next) => {
  try {
    await pool.query('DELETE FROM coupons WHERE id = ?', [Number(req.params.id)]);
    return res.status(200).json({ success: true, message: 'Coupon deleted' });
  } catch (error) {
    return next(error);
  }
};

// Orders Management
export const adminGetOrders = async (req, res, next) => {
  try {
    const data = await listAdminOrders({
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 15,
      status: (req.query.status || '').trim(),
      search: (req.query.search || '').trim(),
    });
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return next(error);
  }
};

export const adminGetOrderDetail = async (req, res, next) => {
  try {
    const data = await getAdminOrderByNumber(req.params.orderNumber);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return next(error);
  }
};

export const adminUpdateOrderStatus = async (req, res, next) => {
  try {
    const { status, payment_status } = req.body;
    const { orderNumber } = req.params;
    await pool.query(
      `UPDATE orders
       SET status = ?, payment_status = COALESCE(?, payment_status)
       WHERE order_number = ?`,
      [status, payment_status || null, orderNumber]
    );
    const data = await getAdminOrderByNumber(orderNumber);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    return res.status(200).json({ success: true, message: 'Order updated', ...data });
  } catch (error) {
    return next(error);
  }
};

export const adminPrintInvoice = async (req, res, next) => {
  try {
    const data = await getAdminOrderByNumber(req.params.orderNumber);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    return streamOrderInvoicePdf(res, data.order, data.items);
  } catch (error) {
    return next(error);
  }
};

// Customers
export const adminListCustomers = async (req, res, next) => {
  try {
    const [customers] = await pool.query(
      `SELECT u.id, u.name, u.email, u.phone, u.is_phone_verified, u.is_active, u.created_at,
              COUNT(DISTINCT o.id) AS order_count,
              COALESCE(SUM(CASE WHEN o.status NOT IN ('cancelled','returned') THEN o.total ELSE 0 END), 0) AS total_spent
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id
       WHERE u.role = 'customer'
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    );
    return res.status(200).json({ success: true, customers });
  } catch (error) {
    return next(error);
  }
};

export const adminToggleCustomerStatus = async (req, res, next) => {
  try {
    await pool.query('UPDATE users SET is_active = ? WHERE id = ? AND role = ?', [
      req.body.is_active ? 1 : 0,
      Number(req.params.id),
      'customer',
    ]);
    return res.status(200).json({ success: true, message: 'Customer status updated' });
  } catch (error) {
    return next(error);
  }
};

// Reviews Moderation
export const adminListReviews = async (req, res, next) => {
  try {
    const [reviews] = await pool.query(
      `SELECT r.id, r.rating, r.comment, r.is_verified_purchase, r.created_at,
              u.name AS user_name, u.email AS user_email,
              p.name AS product_name, p.slug AS product_slug
       FROM reviews r
       INNER JOIN users u ON u.id = r.user_id
       INNER JOIN products p ON p.id = r.product_id
       ORDER BY r.created_at DESC`
    );
    return res.status(200).json({ success: true, reviews });
  } catch (error) {
    return next(error);
  }
};

export const adminDeleteReview = async (req, res, next) => {
  try {
    await pool.query('DELETE FROM reviews WHERE id = ?', [Number(req.params.id)]);
    return res.status(200).json({ success: true, message: 'Review deleted' });
  } catch (error) {
    return next(error);
  }
};

// Settings
export const adminGetSettings = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT setting_key, setting_value FROM settings');
    const settings = Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]));
    return res.status(200).json({ success: true, settings });
  } catch (error) {
    return next(error);
  }
};

export const adminUpdateSettings = async (req, res, next) => {
  try {
    const entries = Object.entries(req.body.settings || {});
    for (const [key, value] of entries) {
      await pool.query(
        `INSERT INTO settings (setting_key, setting_value)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
        [key, String(value)]
      );
    }
    return res.status(200).json({ success: true, message: 'Settings saved' });
  } catch (error) {
    return next(error);
  }
};

// Manual Payment Methods CRUD
export const adminListPaymentMethods = async (req, res, next) => {
  try {
    const [methods] = await pool.query(
      'SELECT * FROM manual_payment_methods ORDER BY sort_order ASC, id ASC'
    );
    return res.status(200).json({ success: true, methods });
  } catch (error) {
    return next(error);
  }
};

export const adminCreatePaymentMethod = async (req, res, next) => {
  try {
    const { provider_name, account_number, account_type, instructions, is_active, sort_order } =
      req.body;
    const [result] = await pool.query(
      `INSERT INTO manual_payment_methods
        (provider_name, account_number, account_type, instructions, is_active, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        provider_name,
        account_number,
        account_type,
        instructions || null,
        is_active ? 1 : 0,
        sort_order,
      ]
    );
    return res.status(201).json({
      success: true,
      id: result.insertId,
      message: 'Payment method added',
    });
  } catch (error) {
    return next(error);
  }
};

export const adminUpdatePaymentMethod = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { provider_name, account_number, account_type, instructions, is_active, sort_order } =
      req.body;
    await pool.query(
      `UPDATE manual_payment_methods
       SET provider_name = ?, account_number = ?, account_type = ?, instructions = ?, is_active = ?, sort_order = ?
       WHERE id = ?`,
      [
        provider_name,
        account_number,
        account_type,
        instructions || null,
        is_active ? 1 : 0,
        sort_order,
        id,
      ]
    );
    return res.status(200).json({ success: true, message: 'Payment method updated' });
  } catch (error) {
    return next(error);
  }
};

export const adminDeletePaymentMethod = async (req, res, next) => {
  try {
    await pool.query('DELETE FROM manual_payment_methods WHERE id = ?', [
      Number(req.params.id),
    ]);
    return res.status(200).json({ success: true, message: 'Payment method deleted' });
  } catch (error) {
    return next(error);
  }
};

// Courier Dispatch (Steadfast / Pathao / RedX)
export const adminDispatchCourier = async (req, res, next) => {
  try {
    const data = await getAdminOrderByNumber(req.params.orderNumber);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const { courierName, trackingCode } = await dispatchToCourier({
      order: data.order,
      courierName: req.body.courier_name,
      trackingCode: req.body.tracking_code,
    });

    await pool.query(
      `UPDATE orders
       SET courier_name = ?,
           courier_tracking_code = ?,
           status = CASE WHEN status IN ('pending', 'confirmed', 'processing') THEN 'shipped' ELSE status END
       WHERE id = ?`,
      [courierName, trackingCode, data.order.id]
    );

    const updated = await getAdminOrderByNumber(req.params.orderNumber);
    return res.status(200).json({
      success: true,
      message: `Dispatched via ${courierName} (${trackingCode})`,
      ...updated,
    });
  } catch (error) {
    return next(error);
  }
};

// Product Q&A Moderation
export const adminListQuestions = async (req, res, next) => {
  try {
    const [questions] = await pool.query(
      `SELECT pq.id, pq.question, pq.answer, pq.answered_at, pq.created_at,
              u.name AS user_name, p.name AS product_name, p.slug AS product_slug
       FROM product_questions pq
       INNER JOIN users u ON u.id = pq.user_id
       INNER JOIN products p ON p.id = pq.product_id
       ORDER BY (pq.answer IS NULL) DESC, pq.created_at DESC`
    );
    return res.status(200).json({ success: true, questions });
  } catch (error) {
    return next(error);
  }
};

export const adminAnswerQuestion = async (req, res, next) => {
  try {
    await pool.query(
      `UPDATE product_questions
       SET answer = ?, answered_by = ?, answered_at = NOW()
       WHERE id = ?`,
      [req.body.answer, req.user.id, Number(req.params.id)]
    );
    return res.status(200).json({ success: true, message: 'Answer saved' });
  } catch (error) {
    return next(error);
  }
};

export const adminDeleteQuestion = async (req, res, next) => {
  try {
    await pool.query('DELETE FROM product_questions WHERE id = ?', [Number(req.params.id)]);
    return res.status(200).json({ success: true, message: 'Question deleted' });
  } catch (error) {
    return next(error);
  }
};

// Bulk CSV Export & Import
const escapeCsv = (val) => {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const parseCsvLine = (line) => {
  const cols = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      cur += '"';
      i += 1;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      cols.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cols.push(cur.trim());
  return cols;
};

export const adminExportProductsCsv = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.name, p.slug, p.sku, p.price, p.discount_price, p.stock,
              b.name AS brand, c.name AS category,
              p.warranty_months, p.warranty_type, p.condition_type, p.status
       FROM products p
       INNER JOIN brands b ON b.id = p.brand_id
       INNER JOIN categories c ON c.id = p.category_id
       ORDER BY p.id ASC`
    );

    const headers = [
      'name',
      'slug',
      'sku',
      'price',
      'discount_price',
      'stock',
      'brand',
      'category',
      'warranty_months',
      'warranty_type',
      'condition_type',
      'status',
    ];
    const lines = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => escapeCsv(r[h])).join(',')),
    ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="tictech-products.csv"');
    return res.status(200).send(lines.join('\n'));
  } catch (error) {
    return next(error);
  }
};

export const adminImportProductsCsv = async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    const rawLines = req.body.csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (rawLines.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'CSV must include a header row and at least one product row',
      });
    }

    const headers = parseCsvLine(rawLines[0]).map((h) => h.toLowerCase());
    const [catRows] = await connection.query('SELECT id, name, slug FROM categories');
    const [brandRows] = await connection.query('SELECT id, name, slug FROM brands');

    const catMap = new Map();
    catRows.forEach((c) => {
      catMap.set(c.name.toLowerCase(), c.id);
      catMap.set(c.slug.toLowerCase(), c.id);
    });
    const brandMap = new Map();
    brandRows.forEach((b) => {
      brandMap.set(b.name.toLowerCase(), b.id);
      brandMap.set(b.slug.toLowerCase(), b.id);
    });

    await connection.beginTransaction();
    let imported = 0;
    let skipped = 0;

    for (let i = 1; i < rawLines.length; i += 1) {
      const vals = parseCsvLine(rawLines[i]);
      const row = {};
      headers.forEach((h, idx) => {
        row[h] = vals[idx] ?? '';
      });

      const name = row.name;
      const price = Number(row.price);
      const brandId = brandMap.get((row.brand || '').toLowerCase()) || brandRows[0]?.id;
      const categoryId = catMap.get((row.category || '').toLowerCase()) || catRows[0]?.id;

      if (!name || !Number.isFinite(price) || price <= 0 || !brandId || !categoryId) {
        skipped += 1;
        continue;
      }

      const slug =
        row.slug ||
        `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now()}-${i}`;
      const sku = row.sku || `TT-CSV-${Date.now().toString().slice(-5)}-${i}`;
      const discountPrice = row.discount_price ? Number(row.discount_price) : null;
      const stock = Number(row.stock) || 0;
      const warrantyMonths = Number(row.warranty_months) || 12;
      const warrantyType = ['official', 'unofficial', 'none'].includes(row.warranty_type)
        ? row.warranty_type
        : 'official';
      const conditionType = ['new', 'used', 'refurbished'].includes(row.condition_type)
        ? row.condition_type
        : 'new';
      const status = ['draft', 'active', 'inactive', 'out_of_stock', 'pre_order'].includes(row.status)
        ? row.status
        : 'active';

      await connection.query(
        `INSERT INTO products
          (name, slug, sku, price, discount_price, stock, brand_id, category_id, warranty_months, warranty_type, condition_type, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           price = VALUES(price),
           discount_price = VALUES(discount_price),
           stock = VALUES(stock),
           status = VALUES(status)`,
        [
          name,
          slug,
          sku,
          price,
          discountPrice,
          stock,
          brandId,
          categoryId,
          warrantyMonths,
          warrantyType,
          conditionType,
          status,
        ]
      );
      imported += 1;
    }

    await connection.commit();
    return res.status(200).json({
      success: true,
      message: `Imported ${imported} product(s)${skipped ? `, skipped ${skipped}` : ''}`,
      imported,
      skipped,
    });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
};
