import { pool } from '../config/db.js';

export const getAllCategoriesWithCounts = async () => {
  const [rows] = await pool.query(
    `SELECT c.id, c.parent_id, c.name, c.slug, c.description, c.image_url, c.sort_order,
            COUNT(p.id) AS product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id AND p.status = 'active'
     WHERE c.is_active = 1
     GROUP BY c.id
     ORDER BY c.sort_order ASC, c.name ASC`
  );
  return rows;
};

export const buildCategoryTree = (rows) => {
  const map = new Map();
  const roots = [];

  for (const row of rows) {
    map.set(row.id, { ...row, children: [] });
  }

  for (const node of map.values()) {
    if (node.parent_id && map.has(node.parent_id)) {
      map.get(node.parent_id).children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
};
