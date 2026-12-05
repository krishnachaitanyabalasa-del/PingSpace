import env from '../config/env.js';
import { Session, User } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { verifyAccessToken } from '../utils/jwt.js';

/**
 * Extracts a JWT access token from the Authorization Bearer header,
 * or from the media-scoped HTTP-only cookie when serving private media assets.
 */
const extractToken = (req) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) {
      return bearer;
    }
  }

  // Private media elements (<img>, <video>, <audio>) cannot attach Bearer headers,
  // so they authenticate via the short-lived HttpOnly cookie scoped to /media.
  const isMediaRequest =
    req.baseUrl === `${env.apiPrefix}/media` ||
    req.originalUrl?.startsWith(`${env.apiPrefix}/media`);

  if (isMediaRequest) {
    const mediaCookieToken = req.cookies?.[env.accessCookieName];
    if (mediaCookieToken) {
      return mediaCookieToken;
    }
  }

  return null;
};

/**
 * Protects private routes by verifying access JWT credentials, active server-side session,
 * and loading req.user + req.authSession.
 */
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) {
    throw ApiError.unauthorized('Authentication required', 'AUTH_REQUIRED');
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw ApiError.unauthorized('Access token expired', 'TOKEN_EXPIRED');
    }
    throw ApiError.unauthorized('Invalid authentication token', 'INVALID_TOKEN');
  }

  const [user, session] = await Promise.all([
    User.findById(decoded.sub),
    Session.findById(decoded.sid).select('_id user revokedAt expiresAt').lean(),
  ]);

  if (!user) {
    throw ApiError.unauthorized(
      'Account associated with this session no longer exists',
      'USER_NOT_FOUND'
    );
  }

  if (
    !session ||
    session.user?.toString() !== user._id.toString() ||
    session.revokedAt ||
    session.expiresAt <= new Date()
  ) {
    throw ApiError.unauthorized('Session has expired or been revoked', 'SESSION_REVOKED');
  }

  req.user = user;
  req.authSession = session;
  req.authToken = token;
  next();
});
