import dotenv from 'dotenv';

dotenv.config();

const parseOrigins = (value) =>
  value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const parseBooleanEnv = (value) => {
  if (value === undefined || value === null || value === '') return undefined;
  return String(value).trim().toLowerCase() === 'true';
};

const parseDurationToMs = (value, fallbackMs) => {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return value;
  }
  if (typeof value !== 'string') return fallbackMs;
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed) * 1000;
  }
  const match = /^(\d+)\s*(ms|s|m|h|d|w)$/i.exec(trimmed);
  if (!match) return fallbackMs;
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = {
    ms: 1,
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
    w: 7 * 24 * 60 * 60 * 1000,
  };
  return amount * (multipliers[unit] || 1000);
};

const baseJwtSecret = process.env.JWT_SECRET || 'pingspace-dev-jwt-secret-change-in-production';
const accessTokenExpiresIn = process.env.ACCESS_TOKEN_EXPIRES_IN || '15m';
const refreshTokenExpiresIn =
  process.env.REFRESH_TOKEN_EXPIRES_IN || process.env.JWT_EXPIRES_IN || '7d';

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isDev: (process.env.NODE_ENV || 'development') === 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  apiPrefix: process.env.API_PREFIX || '/api/v1',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pingspace',
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN || 'http://localhost:5173'),
  jwtSecret: baseJwtSecret,
  accessTokenSecret: process.env.ACCESS_TOKEN_SECRET || baseJwtSecret,
  refreshTokenSecret: process.env.REFRESH_TOKEN_SECRET || `${baseJwtSecret}-refresh`,
  accessTokenExpiresIn,
  refreshTokenExpiresIn,
  jwtExpiresIn: accessTokenExpiresIn,
  accessTokenMaxAgeMs:
    Number(process.env.ACCESS_COOKIE_MAX_AGE_MS) ||
    parseDurationToMs(accessTokenExpiresIn, 15 * 60 * 1000),
  refreshCookieMaxAgeMs:
    Number(process.env.REFRESH_COOKIE_MAX_AGE_MS) ||
    Number(process.env.COOKIE_MAX_AGE_MS) ||
    parseDurationToMs(refreshTokenExpiresIn, 7 * 24 * 60 * 60 * 1000),
  refreshCookieName: process.env.REFRESH_COOKIE_NAME || 'pingspace_refresh_token',
  accessCookieName: process.env.ACCESS_COOKIE_NAME || 'pingspace_media_token',
  jwtCookieName: process.env.JWT_COOKIE_NAME || 'pingspace_token',
  cookieMaxAgeMs:
    Number(process.env.REFRESH_COOKIE_MAX_AGE_MS) ||
    Number(process.env.COOKIE_MAX_AGE_MS) ||
    parseDurationToMs(refreshTokenExpiresIn, 7 * 24 * 60 * 60 * 1000),
  cookieSecure: parseBooleanEnv(process.env.COOKIE_SECURE),
  cookieSameSite: process.env.COOKIE_SAME_SITE || undefined,
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'pingspace/media',
  },
};

export default env;
