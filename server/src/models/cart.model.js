import { pool } from '../config/db.js';

export const getOrCreateCartId = async (userId) => {
  const [rows] = await pool.query('SELECT id FROM carts WHERE user_id = ? LIMIT 1', [userId]);
  if (rows[0]) return rows[0].id;

  const [result] = await pool.query('INSERT INTO carts (user_id) VALUES (?)', [userId]);
  return result.insertId;
};

export const getProductStockAndPrice = async (productId, variantId = null) => {
  const [prodRows] = await pool.query(
    `SELECT id, name, slug, price, discount_price, stock, status
     FROM products WHERE id = ? AND status IN ('active', 'pre_order') LIMIT 1`,
    [productId]
  );
  const product = prodRows[0];
  if (!product) return null;

  if (variantId) {
    const [varRows] = await pool.query(
      `SELECT id, color, storage, sku, price, stock
       FROM product_variants WHERE id = ? AND product_id = ? LIMIT 1`,
      [variantId, productId]
    );
    const variant = varRows[0];
    if (!variant) return null;
    return {
      product,
      variant,
      availableStock: Number(variant.stock),
      unitPrice: Number(variant.price),
    };
  }

  return {
    product,
    variant: null,
    availableStock: Number(product.stock),
    unitPrice: Number(product.discount_price ?? product.price),
  };
};

export const getCartDetails = async (userId) => {
  const cartId = await getOrCreateCartId(userId);

  const [rows] = await pool.query(
    `SELECT ci.id, ci.product_id, ci.variant_id, ci.quantity,
            p.name, p.slug, p.price AS base_price, p.discount_price, p.stock AS product_stock, p.status,
            pv.color, pv.storage, pv.sku AS variant_sku, pv.price AS variant_price, pv.stock AS variant_stock,
            (SELECT pi.image_url FROM product_images pi
             WHERE pi.product_id = p.id
             ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS image
     FROM cart_items ci
     INNER JOIN products p ON p.id = ci.product_id
     LEFT JOIN product_variants pv ON pv.id = ci.variant_id
     WHERE ci.cart_id = ?
     ORDER BY ci.id DESC`,
    [cartId]
  );

  const items = rows.map((r) => {
    const unitPrice = r.variant_id
      ? Number(r.variant_price)
      : Number(r.discount_price ?? r.base_price);
    const availableStock = r.variant_id ? Number(r.variant_stock) : Number(r.product_stock);
    return {
      id: r.id,
      productId: r.product_id,
      variantId: r.variant_id,
      slug: r.slug,
      name: r.name,
      image: r.image || '',
      unitPrice,
      quantity: Number(r.quantity),
      availableStock,
      variant: r.variant_id
        ? { id: r.variant_id, color: r.color, storage: r.storage, sku: r.variant_sku }
        : null,
      lineTotal: unitPrice * Number(r.quantity),
    };
  });

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return { cartId, items, subtotal, itemCount };
};

export const upsertCartItem = async ({ cartId, productId, variantId = null, quantity, availableStock }) => {
  const [existingRows] = await pool.query(
    `SELECT id, quantity FROM cart_items
     WHERE cart_id = ? AND product_id = ? AND (variant_id <=> ?)
     LIMIT 1`,
    [cartId, productId, variantId]
  );

  const existing = existingRows[0];
  const nextQuantity = existing ? Number(existing.quantity) + quantity : quantity;

  if (nextQuantity > availableStock) {
    const err = new Error(`Only ${availableStock} unit(s) available in stock`);
    err.statusCode = 400;
    throw err;
  }

  if (existing) {
    await pool.query('UPDATE cart_items SET quantity = ? WHERE id = ?', [nextQuantity, existing.id]);
    return existing.id;
  }

  const [result] = await pool.query(
    `INSERT INTO cart_items (cart_id, product_id, variant_id, quantity)
     VALUES (?, ?, ?, ?)`,
    [cartId, productId, variantId, nextQuantity]
  );
  return result.insertId;
};

export const findCartItemById = async (itemId, cartId) => {
  const [rows] = await pool.query(
    'SELECT * FROM cart_items WHERE id = ? AND cart_id = ? LIMIT 1',
    [itemId, cartId]
  );
  return rows[0] || null;
};

export const updateCartItemQuantity = async (itemId, quantity) => {
  await pool.query('UPDATE cart_items SET quantity = ? WHERE id = ?', [quantity, itemId]);
};

export const removeCartItem = async (itemId, cartId) => {
  const [result] = await pool.query(
    'DELETE FROM cart_items WHERE id = ? AND cart_id = ?',
    [itemId, cartId]
  );
  return result.affectedRows > 0;
};

export const clearUserCart = async (cartId) => {
  await pool.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
};
