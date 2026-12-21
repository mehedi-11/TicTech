import { pool } from '../config/db.js';

const PRODUCT_CARD_SELECT = `
  p.id, p.name, p.slug, p.price, p.discount_price,
  COALESCE(p.discount_price, p.price) AS effective_price,
  p.stock, p.sku, p.warranty_months, p.warranty_type, p.condition_type, p.is_featured, p.status, p.preorder_release_date, p.created_at,
  b.id AS brand_id, b.name AS brand_name, b.slug AS brand_slug,
  c.id AS category_id, c.name AS category_name, c.slug AS category_slug,
  (SELECT pi.image_url FROM product_images pi
   WHERE pi.product_id = p.id
   ORDER BY pi.is_primary DESC, pi.sort_order ASC, pi.id ASC LIMIT 1) AS primary_image,
  COALESCE(ROUND(AVG(r.rating), 1), 0) AS avg_rating,
  COUNT(DISTINCT r.id) AS review_count,
  COALESCE((SELECT SUM(oi.quantity) FROM order_items oi WHERE oi.product_id = p.id), 0) AS sold_count
`;

const SORT_SQL = {
  newest: 'p.created_at DESC, p.id DESC',
  price_asc: 'effective_price ASC, p.id DESC',
  price: 'effective_price ASC, p.id DESC',
  price_desc: 'effective_price DESC, p.id DESC',
  popularity: 'sold_count DESC, review_count DESC, p.is_featured DESC, p.id DESC',
  rating: 'avg_rating DESC, review_count DESC, p.id DESC',
};

export const listProducts = async (query) => {
  const page = query.page || 1;
  const limit = query.limit || 12;
  const offset = (page - 1) * limit;

  const whereClauses = [`p.status IN ('active', 'pre_order')`];
  const params = [];

  const searchTerm = query.search || query.q;
  if (searchTerm) {
    const like = `%${searchTerm}%`;
    whereClauses.push('(p.name LIKE ? OR p.description LIKE ? OR b.name LIKE ? OR c.name LIKE ?)');
    params.push(like, like, like, like);
  }

  if (query.category) {
    whereClauses.push(
      '(c.slug = ? OR c.id = ? OR c.parent_id = (SELECT id FROM categories WHERE slug = ? LIMIT 1))'
    );
    params.push(query.category, Number(query.category) || 0, query.category);
  }

  if (query.brand) {
    const brands = query.brand.split(',').map((v) => v.trim()).filter(Boolean);
    if (brands.length > 0) {
      const placeholders = brands.map(() => '?').join(', ');
      whereClauses.push(`(b.slug IN (${placeholders}) OR b.id IN (${placeholders}))`);
      params.push(...brands, ...brands.map((v) => Number(v) || 0));
    }
  }

  const minPrice = query.minPrice ?? query.min_price;
  if (minPrice !== undefined) {
    whereClauses.push('COALESCE(p.discount_price, p.price) >= ?');
    params.push(minPrice);
  }

  const maxPrice = query.maxPrice ?? query.max_price;
  if (maxPrice !== undefined) {
    whereClauses.push('COALESCE(p.discount_price, p.price) <= ?');
    params.push(maxPrice);
  }

  const inStockFlag = query.inStock ?? query.in_stock;
  if (inStockFlag === 'true' || inStockFlag === '1') {
    whereClauses.push('p.stock > 0');
  }

  if (query.discount === 'true' || query.discount === '1') {
    whereClauses.push('p.discount_price IS NOT NULL AND p.discount_price < p.price');
  }

  if (query.warranty !== undefined) {
    whereClauses.push('p.warranty_months >= ?');
    params.push(query.warranty);
  }

  const whereSql = whereClauses.join(' AND ');
  const havingSql = query.rating !== undefined ? 'HAVING avg_rating >= ?' : '';
  const havingParams = query.rating !== undefined ? [query.rating] : [];
  const orderSql = SORT_SQL[query.sort] || SORT_SQL.newest;

  const baseFrom = `
    FROM products p
    INNER JOIN brands b ON b.id = p.brand_id
    INNER JOIN categories c ON c.id = p.category_id
    LEFT JOIN reviews r ON r.product_id = p.id
    WHERE ${whereSql}
    GROUP BY p.id
    ${havingSql}
  `;

  const [rows] = await pool.query(
    `SELECT ${PRODUCT_CARD_SELECT}
     ${baseFrom}
     ORDER BY ${orderSql}
     LIMIT ? OFFSET ?`,
    [...params, ...havingParams, limit, offset]
  );

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM (
       SELECT p.id, COALESCE(ROUND(AVG(r.rating), 1), 0) AS avg_rating
       ${baseFrom}
     ) AS filtered_products`,
    [...params, ...havingParams]
  );

  const total = Number(countRow.total) || 0;

  return {
    products: rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

export const getProductBySlug = async (slug) => {
  const [rows] = await pool.query(
    `SELECT ${PRODUCT_CARD_SELECT}, p.description
     FROM products p
     INNER JOIN brands b ON b.id = p.brand_id
     INNER JOIN categories c ON c.id = p.category_id
     LEFT JOIN reviews r ON r.product_id = p.id
     WHERE p.slug = ? AND p.status IN ('active', 'pre_order')
     GROUP BY p.id
     LIMIT 1`,
    [slug]
  );

  const product = rows[0];
  if (!product) {
    return null;
  }

  const [images] = await pool.query(
    `SELECT id, image_url, alt_text, is_primary, sort_order
     FROM product_images
     WHERE product_id = ?
     ORDER BY is_primary DESC, sort_order ASC, id ASC`,
    [product.id]
  );

  const [specs] = await pool.query(
    `SELECT id, spec_key, spec_value, sort_order
     FROM product_specs
     WHERE product_id = ?
     ORDER BY sort_order ASC, id ASC`,
    [product.id]
  );

  const [variants] = await pool.query(
    `SELECT id, color, storage, sku, price, stock
     FROM product_variants
     WHERE product_id = ?
     ORDER BY id ASC`,
    [product.id]
  );

  const [relatedProducts] = await pool.query(
    `SELECT ${PRODUCT_CARD_SELECT}
     FROM products p
     INNER JOIN brands b ON b.id = p.brand_id
     INNER JOIN categories c ON c.id = p.category_id
     LEFT JOIN reviews r ON r.product_id = p.id
     WHERE p.category_id = ? AND p.id != ? AND p.status IN ('active', 'pre_order')
     GROUP BY p.id
     ORDER BY p.is_featured DESC, p.created_at DESC
     LIMIT 4`,
    [product.category_id, product.id]
  );

  const [frequentlyBoughtTogether] = await pool.query(
    `SELECT ${PRODUCT_CARD_SELECT}
     FROM products p
     INNER JOIN brands b ON b.id = p.brand_id
     INNER JOIN categories c ON c.id = p.category_id
     LEFT JOIN reviews r ON r.product_id = p.id
     WHERE p.id != ? AND p.status = 'active' AND p.stock > 0
       AND c.slug IN ('accessories', 'audio')
     GROUP BY p.id
     ORDER BY p.is_featured DESC, p.id ASC
     LIMIT 3`,
    [product.id]
  );

  return {
    product,
    images,
    specs,
    variants,
    relatedProducts,
    frequentlyBoughtTogether,
  };
};

export const getProductsForComparison = async (ids = []) => {
  const cleanIds = ids
    .map((id) => Number(id))
    .filter((id) => Number.isInteger(id) && id > 0)
    .slice(0, 4);

  if (cleanIds.length === 0) return [];

  const placeholders = cleanIds.map(() => '?').join(', ');
  const [products] = await pool.query(
    `SELECT ${PRODUCT_CARD_SELECT}, p.description
     FROM products p
     INNER JOIN brands b ON b.id = p.brand_id
     INNER JOIN categories c ON c.id = p.category_id
     LEFT JOIN reviews r ON r.product_id = p.id
     WHERE p.id IN (${placeholders}) AND p.status IN ('active', 'pre_order')
     GROUP BY p.id`,
    cleanIds
  );

  const [specRows] = await pool.query(
    `SELECT product_id, spec_key, spec_value
     FROM product_specs
     WHERE product_id IN (${placeholders})
     ORDER BY sort_order ASC, id ASC`,
    cleanIds
  );

  const specMap = new Map();
  for (const row of specRows) {
    if (!specMap.has(row.product_id)) specMap.set(row.product_id, {});
    specMap.get(row.product_id)[row.spec_key] = row.spec_value;
  }

  return products.map((p) => ({
    ...p,
    specs: specMap.get(p.id) || {},
  }));
};

export const getSearchSuggestions = async (q) => {
  const like = `%${q}%`;

  const [products] = await pool.query(
    `SELECT p.id, p.name, p.slug, p.price, p.discount_price,
            b.name AS brand_name,
            (SELECT pi.image_url FROM product_images pi
             WHERE pi.product_id = p.id
             ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS primary_image
     FROM products p
     INNER JOIN brands b ON b.id = p.brand_id
     WHERE p.status = 'active' AND (p.name LIKE ? OR b.name LIKE ?)
     ORDER BY p.is_featured DESC, p.name ASC
     LIMIT 6`,
    [like, like]
  );

  const [categories] = await pool.query(
    `SELECT id, name, slug
     FROM categories
     WHERE is_active = 1 AND name LIKE ?
     ORDER BY sort_order ASC
     LIMIT 3`,
    [like]
  );

  const [brands] = await pool.query(
    `SELECT id, name, slug
     FROM brands
     WHERE is_active = 1 AND name LIKE ?
     ORDER BY name ASC
     LIMIT 3`,
    [like]
  );

  return { products, categories, brands };
};

export const getHomeProductsData = async () => {
  const [featured] = await pool.query(
    `SELECT ${PRODUCT_CARD_SELECT}
     FROM products p
     INNER JOIN brands b ON b.id = p.brand_id
     INNER JOIN categories c ON c.id = p.category_id
     LEFT JOIN reviews r ON r.product_id = p.id
     WHERE p.status = 'active' AND p.is_featured = 1
     GROUP BY p.id
     ORDER BY p.created_at DESC, p.id DESC
     LIMIT 8`
  );

  const [dealsOfTheDay] = await pool.query(
    `SELECT ${PRODUCT_CARD_SELECT},
            ROUND(((p.price - p.discount_price) / p.price) * 100) AS discount_percent
     FROM products p
     INNER JOIN brands b ON b.id = p.brand_id
     INNER JOIN categories c ON c.id = p.category_id
     LEFT JOIN reviews r ON r.product_id = p.id
     WHERE p.status = 'active' AND p.discount_price IS NOT NULL AND p.discount_price < p.price
     GROUP BY p.id
     ORDER BY discount_percent DESC, p.id DESC
     LIMIT 8`
  );

  const [newArrivals] = await pool.query(
    `SELECT ${PRODUCT_CARD_SELECT}
     FROM products p
     INNER JOIN brands b ON b.id = p.brand_id
     INNER JOIN categories c ON c.id = p.category_id
     LEFT JOIN reviews r ON r.product_id = p.id
     WHERE p.status = 'active'
     GROUP BY p.id
     ORDER BY p.created_at DESC, p.id DESC
     LIMIT 8`
  );

  const [categories] = await pool.query(
    `SELECT id, name, slug
     FROM categories
     WHERE is_active = 1 AND parent_id IS NULL
     ORDER BY sort_order ASC, id ASC`
  );

  const bestSellersByCategory = [];
  for (const cat of categories) {
    const [items] = await pool.query(
      `SELECT ${PRODUCT_CARD_SELECT}
       FROM products p
       INNER JOIN brands b ON b.id = p.brand_id
       INNER JOIN categories c ON c.id = p.category_id
       LEFT JOIN reviews r ON r.product_id = p.id
       WHERE p.status = 'active' AND p.category_id = ?
       GROUP BY p.id
       ORDER BY sold_count DESC, p.is_featured DESC, p.id DESC
       LIMIT 4`,
      [cat.id]
    );
    if (items.length > 0) {
      bestSellersByCategory.push({
        category: cat,
        products: items,
      });
    }
  }

  return {
    featured,
    dealsOfTheDay,
    newArrivals,
    bestSellersByCategory,
  };
};
