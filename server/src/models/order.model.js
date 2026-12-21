import { pool } from '../config/db.js';
import { createAddress, findAddressByIdForUser } from './address.model.js';
import { calculateCouponDiscount } from './coupon.model.js';
import { computeShippingFee } from './location.model.js';

const generateOrderNumber = async (connection) => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const datePart = `${y}${m}${d}`;
  const prefix = `ORD-${datePart}-`;

  const [[row]] = await connection.query(
    `SELECT COUNT(*) AS countToday FROM orders WHERE order_number LIKE ?`,
    [`${prefix}%`]
  );
  const seq = String((Number(row.countToday) || 0) + 1).padStart(4, '0');
  return `${prefix}${seq}`;
};

export const createOrderTransaction = async ({
  userId,
  addressId,
  shippingAddress,
  saveAddress,
  paymentMethod = 'cod',
  manualPayment = null,
  couponCode = '',
  notes = '',
}) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // 1. Resolve shipping address
    let addr = null;
    if (addressId) {
      addr = await findAddressByIdForUser(addressId, userId, connection);
      if (!addr) {
        const err = new Error('Selected shipping address not found');
        err.statusCode = 404;
        throw err;
      }
    } else if (shippingAddress) {
      if (saveAddress) {
        addr = await createAddress(userId, shippingAddress, connection);
      } else {
        addr = {
          full_name: shippingAddress.fullName,
          phone: shippingAddress.phone,
          division: shippingAddress.division,
          district: shippingAddress.district,
          upazila: shippingAddress.upazila,
          street_address: shippingAddress.streetAddress,
          postal_code: shippingAddress.postalCode || null,
        };
      }
    }

    // 2. Load user's cart
    const [[cartRow]] = await connection.query(
      'SELECT id FROM carts WHERE user_id = ? LIMIT 1',
      [userId]
    );
    if (!cartRow) {
      const err = new Error('Your cart is empty');
      err.statusCode = 400;
      throw err;
    }

    const [cartItems] = await connection.query(
      'SELECT id, product_id, variant_id, quantity FROM cart_items WHERE cart_id = ?',
      [cartRow.id]
    );
    if (cartItems.length === 0) {
      const err = new Error('Your cart is empty');
      err.statusCode = 400;
      throw err;
    }

    // 3. Lock & validate stock, compute subtotal, and decrement stock
    let subtotal = 0;
    const preparedItems = [];

    for (const item of cartItems) {
      const [[product]] = await connection.query(
        `SELECT id, name, sku, price, discount_price, stock, status
         FROM products WHERE id = ? FOR UPDATE`,
        [item.product_id]
      );
      if (!product || (product.status !== 'active' && product.status !== 'pre_order')) {
        const err = new Error('A product in your cart is no longer available');
        err.statusCode = 400;
        throw err;
      }

      let unitPrice = Number(product.discount_price ?? product.price);
      let itemSku = product.sku;
      let variantLabel = null;

      if (item.variant_id) {
        const [[variant]] = await connection.query(
          `SELECT id, color, storage, sku, price, stock
           FROM product_variants WHERE id = ? AND product_id = ? FOR UPDATE`,
          [item.variant_id, item.product_id]
        );
        if (!variant || Number(variant.stock) < item.quantity) {
          const err = new Error(`Insufficient stock for "${product.name}"`);
          err.statusCode = 400;
          throw err;
        }
        unitPrice = Number(variant.price);
        itemSku = variant.sku;
        variantLabel = [variant.color, variant.storage].filter(Boolean).join(' / ') || null;

        await connection.query(
          'UPDATE product_variants SET stock = stock - ? WHERE id = ?',
          [item.quantity, variant.id]
        );
      } else if (Number(product.stock) < item.quantity) {
        const err = new Error(`Insufficient stock for "${product.name}"`);
        err.statusCode = 400;
        throw err;
      }

      await connection.query(
        'UPDATE products SET stock = GREATEST(0, stock - ?) WHERE id = ?',
        [item.quantity, product.id]
      );

      const lineTotal = unitPrice * Number(item.quantity);
      subtotal += lineTotal;

      preparedItems.push({
        productId: product.id,
        variantId: item.variant_id || null,
        productName: product.name,
        sku: itemSku,
        variantLabel,
        unitPrice,
        quantity: Number(item.quantity),
        totalPrice: lineTotal,
      });
    }

    // 4. Validate & apply coupon if provided
    let discountAmount = 0;
    let appliedCouponCode = null;
    if (couponCode) {
      const [[coupon]] = await connection.query(
        `SELECT * FROM coupons
         WHERE code = ?
           AND is_active = 1
           AND (starts_at IS NULL OR starts_at <= NOW())
           AND (expires_at IS NULL OR expires_at >= NOW())
         FOR UPDATE`,
        [couponCode.toUpperCase()]
      );

      if (!coupon) {
        const err = new Error('Invalid or expired coupon code');
        err.statusCode = 400;
        throw err;
      }

      const couponResult = calculateCouponDiscount(coupon, subtotal);
      if (!couponResult.valid) {
        const err = new Error(couponResult.message);
        err.statusCode = 400;
        throw err;
      }

      discountAmount = couponResult.discountAmount;
      appliedCouponCode = coupon.code;
      await connection.query(
        'UPDATE coupons SET used_count = used_count + 1 WHERE id = ?',
        [coupon.id]
      );
    }

    // 5. Compute delivery fee from settings & generate order number
    const shippingFee = await computeShippingFee(addr.district, connection);
    const total = Math.max(0, subtotal - discountAmount + shippingFee);
    const orderNumber = await generateOrderNumber(connection);

    // 6. Insert order
    const [orderResult] = await connection.query(
      `INSERT INTO orders
        (user_id, order_number, status, payment_method, payment_status,
         payment_provider, payment_sender_number, payment_trx_id,
         subtotal, discount_amount, shipping_fee, total, coupon_code,
         shipping_name, shipping_phone, shipping_division, shipping_district,
         shipping_upazila, shipping_address, shipping_postal_code, notes)
       VALUES (?, ?, 'pending', ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        orderNumber,
        paymentMethod,
        manualPayment?.providerName || null,
        manualPayment?.senderNumber || null,
        manualPayment?.trxId || null,
        subtotal,
        discountAmount,
        shippingFee,
        total,
        appliedCouponCode,
        addr.full_name,
        addr.phone,
        addr.division,
        addr.district,
        addr.upazila,
        addr.street_address,
        addr.postal_code || null,
        notes || null,
      ]
    );

    const orderId = orderResult.insertId;

    // 7. Insert order items
    for (const item of preparedItems) {
      await connection.query(
        `INSERT INTO order_items
          (order_id, product_id, variant_id, product_name, sku, variant_label, unit_price, quantity, total_price)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          item.productId,
          item.variantId,
          item.productName,
          item.sku,
          item.variantLabel,
          item.unitPrice,
          item.quantity,
          item.totalPrice,
        ]
      );
    }

    // 8. Clear user's cart
    await connection.query('DELETE FROM cart_items WHERE cart_id = ?', [cartRow.id]);

    await connection.commit();

    const [[createdOrder]] = await connection.query(
      'SELECT * FROM orders WHERE id = ? LIMIT 1',
      [orderId]
    );

    return { order: createdOrder, items: preparedItems };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const getUserOrders = async (userId) => {
  const [rows] = await pool.query(
    `SELECT o.*,
            (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
     FROM orders o
     WHERE o.user_id = ?
     ORDER BY o.created_at DESC, o.id DESC`,
    [userId]
  );
  return rows;
};

export const getOrderByNumberForUser = async (orderNumber, userId) => {
  const [[order]] = await pool.query(
    `SELECT * FROM orders WHERE order_number = ? AND user_id = ? LIMIT 1`,
    [orderNumber, userId]
  );
  if (!order) return null;

  const [items] = await pool.query(
    `SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC`,
    [order.id]
  );

  return { order, items };
};

export const trackOrderPublic = async (orderNumber, phone) => {
  const [[order]] = await pool.query(
    `SELECT order_number, status, payment_method, payment_status,
            courier_name, courier_tracking_code,
            subtotal, discount_amount, shipping_fee, total,
            shipping_name, shipping_division, shipping_district, shipping_upazila,
            created_at, updated_at
     FROM orders
     WHERE order_number = ? AND shipping_phone = ?
     LIMIT 1`,
    [orderNumber.trim(), phone.trim()]
  );
  if (!order) return null;

  const [items] = await pool.query(
    `SELECT oi.product_name, oi.variant_label, oi.quantity, oi.unit_price, oi.total_price
     FROM order_items oi
     INNER JOIN orders o ON o.id = oi.order_id
     WHERE o.order_number = ?
     ORDER BY oi.id ASC`,
    [orderNumber.trim()]
  );

  return { order, items };
};

export const setOrderTransactionId = async (orderId, tranId) => {
  await pool.query(
    'UPDATE orders SET payment_tran_id = ? WHERE id = ?',
    [tranId, orderId]
  );
};

export const findOrderByTranId = async (tranId) => {
  const [[order]] = await pool.query(
    `SELECT o.*, u.email AS user_email
     FROM orders o
     INNER JOIN users u ON u.id = o.user_id
     WHERE o.payment_tran_id = ?
     LIMIT 1`,
    [tranId]
  );
  return order || null;
};

export const markOrderPaymentPaid = async ({ orderId, valId }) => {
  await pool.query(
    `UPDATE orders
     SET payment_status = 'paid',
         payment_val_id = ?,
         status = CASE WHEN status = 'pending' THEN 'confirmed' ELSE status END
     WHERE id = ?`,
    [valId, orderId]
  );
  const [[updated]] = await pool.query('SELECT * FROM orders WHERE id = ? LIMIT 1', [orderId]);
  return updated;
};

export const markOrderPaymentFailed = async (orderId) => {
  await pool.query(
    `UPDATE orders
     SET payment_status = CASE WHEN payment_status = 'paid' THEN 'paid' ELSE 'failed' END
     WHERE id = ?`,
    [orderId]
  );
};

export const cancelOrderTransaction = async (orderNumber, userId) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [[order]] = await connection.query(
      `SELECT * FROM orders WHERE order_number = ? AND user_id = ? FOR UPDATE`,
      [orderNumber, userId]
    );
    if (!order) {
      const err = new Error('Order not found');
      err.statusCode = 404;
      throw err;
    }

    if (order.status !== 'pending' && order.status !== 'confirmed') {
      const err = new Error(
        `Cannot cancel order in "${order.status}" status`
      );
      err.statusCode = 400;
      throw err;
    }

    const [items] = await connection.query(
      'SELECT product_id, variant_id, quantity FROM order_items WHERE order_id = ?',
      [order.id]
    );

    for (const item of items) {
      await connection.query(
        'UPDATE products SET stock = stock + ? WHERE id = ?',
        [item.quantity, item.product_id]
      );
      if (item.variant_id) {
        await connection.query(
          'UPDATE product_variants SET stock = stock + ? WHERE id = ?',
          [item.quantity, item.variant_id]
        );
      }
    }

    await connection.query(
      `UPDATE orders SET status = 'cancelled' WHERE id = ?`,
      [order.id]
    );

    await connection.commit();
    return getOrderByNumberForUser(orderNumber, userId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
