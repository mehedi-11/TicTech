import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { apiLimiter } from './middleware/rateLimit.middleware.js';
import { csrfOriginCheck, sanitizeInput } from './middleware/security.middleware.js';
import { getSitemapXml } from './controllers/sitemap.controller.js';
import { notFoundHandler, errorHandler } from './middleware/error.middleware.js';
import { ensureUploadsDir, UPLOADS_DIR } from './services/upload.service.js';

const app = express();

// Security headers (allow cross-origin images from /uploads)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS configuration (allow local dev ports 5173-5175)
const allowedOrigins = [env.clientUrl, 'http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175'];
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

// HTTP request logging
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

// Body & cookie parsers
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(sanitizeInput);
app.use(csrfOriginCheck);

// Static uploads directory
ensureUploadsDir();
app.use('/uploads', express.static(UPLOADS_DIR));

// Dynamic SEO sitemap
app.get('/sitemap.xml', getSitemapXml);

// Rate limiting on /api routes
app.use('/api', apiLimiter);

// API routes
app.use('/api', routes);

// 404 & global error handlers
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
