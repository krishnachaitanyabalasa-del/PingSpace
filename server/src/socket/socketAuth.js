import { Session, User } from '../models/index.js';
import { verifyAccessToken } from '../utils/jwt.js';

const extractSocketToken = (socket) => {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === 'string' && authToken.trim()) {
    return authToken.trim();
  }

  const authHeader = socket.handshake.headers?.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) {
      return bearer;
    }
  }

  return null;
};

/**
 * Authenticates incoming Socket.IO connections using the in-memory JWT access token
 * and verifies that the underlying server session is still active.
 */
export const socketAuthMiddleware = async (socket, next) => {
  try {
    const token = extractSocketToken(socket);
    if (!token) {
      return next(new Error('AUTH_REQUIRED'));
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return next(new Error('TOKEN_EXPIRED'));
      }
      return next(new Error('INVALID_TOKEN'));
    }

    const [user, session] = await Promise.all([
      User.findById(decoded.sub),
      Session.findById(decoded.sid).select('_id user revokedAt expiresAt').lean(),
    ]);

    if (!user) {
      return next(new Error('USER_NOT_FOUND'));
    }

    if (
      !session ||
      session.user?.toString() !== user._id.toString() ||
      session.revokedAt ||
      session.expiresAt <= new Date()
    ) {
      return next(new Error('SESSION_REVOKED'));
    }

    socket.user = user;
    socket.userId = user._id.toString();
    socket.sessionId = session._id.toString();
    return next();
  } catch (error) {
    return next(error);
  }
};
