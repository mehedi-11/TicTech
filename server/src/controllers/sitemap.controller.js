import { pool } from '../config/db.js';
import { env } from '../config/env.js';

export const getSitemapXml = async (req, res, next) => {
  try {
    const baseUrl = env.clientUrl.replace(/\/$/, '');
    const staticPaths = [
      '/',
      '/about',
      '/contact',
      '/faq',
      '/privacy-policy',
      '/return-policy',
      '/terms',
      '/compare',
    ];

    const [categories] = await pool.query(
      'SELECT slug, updated_at FROM categories WHERE is_active = 1'
    );
    const [brands] = await pool.query(
      'SELECT slug, updated_at FROM brands WHERE is_active = 1'
    );
    const [products] = await pool.query(
      "SELECT slug, updated_at FROM products WHERE status IN ('active', 'pre_order')"
    );

    const urls = [
      ...staticPaths.map((p) => ({ loc: `${baseUrl}${p}`, lastmod: null })),
      ...categories.map((c) => ({
        loc: `${baseUrl}/category/${c.slug}`,
        lastmod: c.updated_at,
      })),
      ...brands.map((b) => ({
        loc: `${baseUrl}/brand/${b.slug}`,
        lastmod: b.updated_at,
      })),
      ...products.map((p) => ({
        loc: `${baseUrl}/product/${p.slug}`,
        lastmod: p.updated_at,
      })),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>${
      u.lastmod
        ? `\n    <lastmod>${new Date(u.lastmod).toISOString().slice(0, 10)}</lastmod>`
        : ''
    }
  </url>`
  )
  .join('\n')}
</urlset>`;

    res.header('Content-Type', 'application/xml');
    return res.status(200).send(xml);
  } catch (error) {
    return next(error);
  }
};
