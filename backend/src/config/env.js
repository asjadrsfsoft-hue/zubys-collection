require('dotenv').config();

const clean = (val, fallback = '') => {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return trimmed || fallback;
};

const vercelHost = clean(process.env.VERCEL_PROJECT_PRODUCTION_URL) || clean(process.env.VERCEL_URL);
const defaultFrontendUrl = vercelHost ? `https://${vercelHost}` : 'http://localhost:5173';
const nodeEnv = clean(process.env.NODE_ENV, 'development');
const cookieSecureRaw = clean(process.env.COOKIE_SECURE);

const env = {
  PORT: parseInt(clean(process.env.PORT, '4000'), 10),
  NODE_ENV: nodeEnv,
  DATABASE_URL: clean(process.env.DATABASE_URL, 'file:../../database/zubys.db'),
  JWT_SECRET: clean(process.env.JWT_SECRET, 'dev-only-change-in-production-secret-key'),
  JWT_EXPIRES_IN: clean(process.env.JWT_EXPIRES_IN, '7d'),
  COOKIE_SECURE: cookieSecureRaw === 'true' || nodeEnv === 'production',
  FRONTEND_URL: clean(process.env.FRONTEND_URL, defaultFrontendUrl),
  RATE_LIMIT_WINDOW_MS: parseInt(clean(process.env.RATE_LIMIT_WINDOW_MS, '900000'), 10),
  RATE_LIMIT_MAX: parseInt(clean(process.env.RATE_LIMIT_MAX, '500'), 10),
};

module.exports = env;
