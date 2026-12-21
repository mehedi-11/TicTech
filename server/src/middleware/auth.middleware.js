import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { findUserById } from '../models/user.model.js';

/**
 * Extracts JWT from httpOnly cookie or Authorization Bearer header,
 * verifies it, and attaches the active user record to req.user.
 */
export const authRequired = async (req, res, next) => {
  try {
    let token = req.cookies?.token;

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    const decoded = jwt.verify(token, env.jwt.secret);
    const user = await findUserById(decoded.id);

    if (!user || !user.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or deactivated account',
      });
    }

    req.user = user;
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token',
    });
  }
};

/**
 * Restricts route access to users with role === 'admin'.
 */
export const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: admin access required',
    });
  }
  return next();
};
