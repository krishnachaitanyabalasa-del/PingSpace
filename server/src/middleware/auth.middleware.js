import env from '../config/env.js';
import User from '../models/User.model.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { verifyAuthToken } from '../utils/jwt.js';

/**
 * Extracts a JWT from the HTTP-only session cookie or Authorization Bearer header.
 */
const extractToken = (req) => {
  const cookieToken = req.cookies?.[env.jwtCookieName];
  if (cookieToken) {
    return cookieToken;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  return null;
};

/**
 * Protects private routes by verifying JWT credentials and loading req.user.
 */
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) {
    throw ApiError.unauthorized('Authentication required', 'AUTH_REQUIRED');
  }

  let decoded;
  try {
    decoded = verifyAuthToken(token);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw ApiError.unauthorized('Session expired. Please sign in again.', 'TOKEN_EXPIRED');
    }
    throw ApiError.unauthorized('Invalid authentication token', 'INVALID_TOKEN');
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    throw ApiError.unauthorized('Account associated with this session no longer exists', 'USER_NOT_FOUND');
  }

  req.user = user;
  req.authToken = token;
  next();
});
