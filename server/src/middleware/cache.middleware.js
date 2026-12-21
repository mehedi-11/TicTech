/**
 * Sets HTTP Cache-Control headers for safe public read-only endpoints.
 */
export const cachePublic = (maxAgeSeconds = 60) => (req, res, next) => {
  if (req.method === 'GET') {
    res.set(
      'Cache-Control',
      `public, max-age=${maxAgeSeconds}, stale-while-revalidate=${maxAgeSeconds * 2}`
    );
  }
  return next();
};
