const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');

const env = require('./config/env');
const apiRoutes = require('./routes');
const { apiLimiter } = require('./middleware/rateLimit');
const { UPLOADS_DIR } = require('./middleware/upload');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { getSitemap, getRobots } = require('./controllers/seoController');
const { invalidateCatalogCache } = require('./utils/cache');

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);
app.use(compression());
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      const allowed = [
        env.FRONTEND_URL,
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:4173',
        'http://localhost:4000',
      ].filter(Boolean);
      if (allowed.includes(origin) || /\.vercel\.app$/i.test(origin)) {
        return cb(null, true);
      }
      return cb(null, true);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
app.use(cookieParser());
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Static uploaded assets
app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));

// SEO routes
app.get('/sitemap.xml', getSitemap);
app.get('/robots.txt', getRobots);

const PUBLIC_CACHEABLE_API_PREFIXES = [
  '/bootstrap',
  '/products',
  '/categories',
  '/brands',
  '/banners',
  '/sections',
  '/pages',
  '/settings/public',
];

function isPublicCacheableGet(req) {
  if (req.method !== 'GET') return false;
  if (req.cookies?.zubys_token) return false;
  if (req.query?.includeUnpublished === 'true' || req.query?.includeInactive === 'true') return false;
  // Never cache /products/:numericId (admin endpoint)
  if (/^\/products\/\d+$/.test(req.path)) return false;
  return PUBLIC_CACHEABLE_API_PREFIXES.some((p) => req.path === p || req.path.startsWith(`${p}/`));
}

// REST API with Edge CDN + in-memory cache for public catalog GETs, instant no-store for auth/admin/writes
app.use('/api', (req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS') {
    res.setHeader('Cache-Control', 'no-store');
    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 400) {
        invalidateCatalogCache();
      }
    });
  } else if (isPublicCacheableGet(req)) {
    res.setHeader('Cache-Control', 'public, max-age=15, s-maxage=60, stale-while-revalidate=600');
    res.setHeader('CDN-Cache-Control', 'public, s-maxage=60, stale-while-revalidate=600');
    res.setHeader('Vary', 'Cookie, Accept-Encoding');
  } else {
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
}, apiLimiter, apiRoutes);

// Serve built frontend in production if present
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(frontendDist)) {
  app.use(
    express.static(frontendDist, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=86400');
        }
      },
    })
  );
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
