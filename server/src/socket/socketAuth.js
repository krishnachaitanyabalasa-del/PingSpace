import env from '../config/env.js';
import User from '../models/User.model.js';
import { verifyAuthToken } from '../utils/jwt.js';

const parseCookieHeader = (cookieHeader = '') => {
  const cookies = {};
  if (!cookieHeader) return cookies;

  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const rawValue = part.slice(eqIdx + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawValue);
    } catch {
      cookies[key] = rawValue;
    }
  }
  return cookies;
};

const extractSocketToken = (socket) => {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === 'string' && authToken.trim()) {
    return authToken.trim();
  }

  const authHeader = socket.handshake.headers?.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  const cookies = parseCookieHeader(socket.handshake.headers?.cookie);
  if (cookies[env.jwtCookieName]) {
    return cookies[env.jwtCookieName];
  }

  return null;
};

/**
 * Authenticates incoming Socket.IO connections using the JWT cookie or Bearer/auth token.
 */
export const socketAuthMiddleware = async (socket, next) => {
  try {
    const token = extractSocketToken(socket);
    if (!token) {
      return next(new Error('AUTH_REQUIRED'));
    }

    let decoded;
    try {
      decoded = verifyAuthToken(token);
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return next(new Error('TOKEN_EXPIRED'));
      }
      return next(new Error('INVALID_TOKEN'));
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      return next(new Error('USER_NOT_FOUND'));
    }

    socket.user = user;
    socket.userId = user._id.toString();
    return next();
  } catch (error) {
    return next(error);
  }
};
