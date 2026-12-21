import { pool } from '../config/db.js';

export const getHealth = async (req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.status(200).json({
      success: true,
      service: 'TicTech API',
      status: 'ok',
      database: 'connected',
      currency: 'BDT',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return res.status(503).json({
      success: false,
      service: 'TicTech API',
      status: 'degraded',
      database: 'disconnected',
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
};
