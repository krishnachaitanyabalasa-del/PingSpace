import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';

/**
 * Computes a SHA-256 hex digest for storing refresh tokens safely at rest.
 */
export const hashToken = (token) =>
  crypto.createHash('sha256').update(String(token)).digest('hex');

/**
 * Compares two hex digests in constant time to prevent timing side-channels.
 */
export const timingSafeEqualHex = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length === 0 || bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
};

/**
 * Signs a short-lived JWT access token bound to a specific user and active session.
 */
export const signAccessToken = (userId, sessionId) =>
  jwt.sign(
    {
      sub: userId.toString(),
      sid: sessionId.toString(),
      type: 'access',
    },
    env.accessTokenSecret,
    {
      expiresIn: env.accessTokenExpiresIn,
    }
  );

/**
 * Verifies an access token JWT and validates its claim structure.
 */
export const verifyAccessToken = (token) => {
  const decoded = jwt.verify(token, env.accessTokenSecret);
  if (decoded?.type !== 'access' || !decoded?.sub || !decoded?.sid) {
    const err = new Error('Invalid access token claims');
    err.name = 'JsonWebTokenError';
    throw err;
  }
  return decoded;
};

/**
 * Signs a rotating refresh token JWT containing a unique token identifier (jti) and session ID.
 */
export const signRefreshToken = (userId, sessionId) =>
  jwt.sign(
    {
      sub: userId.toString(),
      sid: sessionId.toString(),
      jti: crypto.randomUUID(),
      type: 'refresh',
    },
    env.refreshTokenSecret,
    {
      expiresIn: env.refreshTokenExpiresIn,
    }
  );

/**
 * Verifies a refresh token JWT and validates its claim structure.
 */
export const verifyRefreshToken = (token) => {
  const decoded = jwt.verify(token, env.refreshTokenSecret);
  if (decoded?.type !== 'refresh' || !decoded?.sub || !decoded?.sid || !decoded?.jti) {
    const err = new Error('Invalid refresh token claims');
    err.name = 'JsonWebTokenError';
    throw err;
  }
  return decoded;
};

/**
 * Decodes an access token ignoring expiration (used only for best-effort session cleanup on logout).
 */
export const verifyAccessTokenIgnoreExpiration = (token) => {
  const decoded = jwt.verify(token, env.accessTokenSecret, { ignoreExpiration: true });
  if (decoded?.type !== 'access' || !decoded?.sub || !decoded?.sid) {
    return null;
  }
  return decoded;
};

// Backward-compatible aliases
export const signAuthToken = signAccessToken;
export const verifyAuthToken = verifyAccessToken;

const resolveCookieSecurity = (req) => {
  const isHttps = Boolean(
    req?.secure || req?.headers?.['x-forwarded-proto']?.split(',')[0]?.trim() === 'https'
  );
  const secure =
    env.cookieSecure !== undefined ? env.cookieSecure : Boolean(env.isProd || isHttps);
  const sameSite = env.cookieSameSite || (secure && env.isProd ? 'none' : 'lax');
  return { secure, sameSite };
};

export const getRefreshCookieOptions = (req) => {
  const { secure, sameSite } = resolveCookieSecurity(req);
  return {
    httpOnly: true,
    secure,
    sameSite,
    maxAge: env.refreshCookieMaxAgeMs,
    path: `${env.apiPrefix}/auth`,
  };
};

export const getMediaAccessCookieOptions = (req) => {
  const { secure, sameSite } = resolveCookieSecurity(req);
  return {
    httpOnly: true,
    secure,
    sameSite,
    maxAge: env.accessTokenMaxAgeMs,
    path: `${env.apiPrefix}/media`,
  };
};

export const setAuthCookies = (res, { refreshToken, accessToken }, req) => {
  if (refreshToken) {
    res.cookie(env.refreshCookieName, refreshToken, getRefreshCookieOptions(req));
  }
  if (accessToken) {
    res.cookie(env.accessCookieName, accessToken, getMediaAccessCookieOptions(req));
  }
};

export const clearAuthCookies = (res, req) => {
  const { maxAge: _refreshMaxAge, ...refreshBase } = getRefreshCookieOptions(req);
  const { maxAge: _mediaMaxAge, ...mediaBase } = getMediaAccessCookieOptions(req);
  const { secure, sameSite } = resolveCookieSecurity(req);

  res.clearCookie(env.refreshCookieName, refreshBase);
  res.clearCookie(env.accessCookieName, mediaBase);
  res.clearCookie(env.jwtCookieName, {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
  });
};
