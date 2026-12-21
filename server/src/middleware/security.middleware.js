import { env } from '../config/env.js';

const STRIP_HTML_TAGS = /<[^>]*>?/gm;
const SKIP_SANITIZE_KEYS = new Set(['password', 'currentPassword', 'newPassword', 'confirmPassword']);

const sanitizeValue = (val, key = '') => {
  if (SKIP_SANITIZE_KEYS.has(key)) return val;
  if (typeof val === 'string') {
    return val.replace(STRIP_HTML_TAGS, '').trim();
  }
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeValue(item));
  }
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = sanitizeValue(v, k);
    }
    return out;
  }
  return val;
};

/**
 * Recursively trims and strips HTML tags from incoming req.body strings (XSS hardening).
 */
export const sanitizeInput = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  return next();
};

/**
 * CSRF protection for cookie-authenticated state-changing requests.
 * Skips external SSLCommerz payment callbacks.
 */
export const csrfOriginCheck = (req, res, next) => {
  const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);
  if (safeMethods.has(req.method)) return next();
  if (req.originalUrl.startsWith('/api/payment/sslcommerz/')) return next();

  // Only enforce Origin/Referer when cookie auth is present without Bearer header
  const usesCookieAuth = Boolean(req.cookies?.token) && !req.headers.authorization;
  if (!usesCookieAuth) return next();

  const origin = req.headers.origin || req.headers.referer;
  if (!origin || !origin.startsWith(env.clientUrl)) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: CSRF origin check failed',
    });
  }
  return next();
};
