import jwt from 'jsonwebtoken';
import env from '../config/env.js';

/**
 * Signs a JWT access token containing the user's subject ID.
 */
export const signAuthToken = (userId) =>
  jwt.sign({ sub: userId.toString() }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

/**
 * Verifies a JWT token and returns its decoded payload.
 */
export const verifyAuthToken = (token) => jwt.verify(token, env.jwtSecret);

/**
 * Returns cookie options for persistent HTTP-only session cookies.
 */
export const getAuthCookieOptions = () => ({
  httpOnly: true,
  secure: env.isProd,
  sameSite: env.isProd ? 'none' : 'lax',
  maxAge: env.cookieMaxAgeMs,
  path: '/',
});

export const setAuthCookie = (res, token) => {
  res.cookie(env.jwtCookieName, token, getAuthCookieOptions());
};

export const clearAuthCookie = (res) => {
  const { maxAge: _maxAge, ...baseOptions } = getAuthCookieOptions();
  res.clearCookie(env.jwtCookieName, baseOptions);
};
