import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { Session, User } from '../models/index.js';
import { disconnectSessionSockets, disconnectUserSockets } from '../socket/index.js';
import { isUserOnline } from '../socket/socketState.js';
import ApiError from '../utils/ApiError.js';
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  timingSafeEqualHex,
  verifyAccessTokenIgnoreExpiration,
  verifyRefreshToken,
} from '../utils/jwt.js';

const sanitizeMeta = (value, maxLength) => {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
};

const createSessionForUser = async (user, { userAgent = '', ipAddress = '' } = {}) => {
  const session = new Session({
    user: user._id,
    familyId: crypto.randomUUID(),
    expiresAt: new Date(Date.now() + env.refreshCookieMaxAgeMs),
    lastUsedAt: new Date(),
    userAgent: sanitizeMeta(userAgent, 300),
    ipAddress: sanitizeMeta(ipAddress, 100),
  });

  const refreshToken = signRefreshToken(user._id, session._id);
  const accessToken = signAccessToken(user._id, session._id);
  session.currentTokenHash = hashToken(refreshToken);

  await session.save();
  return { session, accessToken, refreshToken };
};

/**
 * Registers a new user account, hashes the password via Mongoose hook,
 * creates a persistent server-side session, and issues access + refresh tokens.
 */
export const registerUser = async ({
  name,
  username,
  email,
  password,
  userAgent = '',
  ipAddress = '',
}) => {
  const existingEmail = await User.findOne({ email }).lean();
  if (existingEmail) {
    throw ApiError.conflict(
      'An account with this email already exists',
      { field: 'email' },
      'EMAIL_TAKEN'
    );
  }

  if (username) {
    const existingUsername = await User.findOne({ username }).lean();
    if (existingUsername) {
      throw ApiError.conflict(
        'This username is already taken',
        { field: 'username' },
        'USERNAME_TAKEN'
      );
    }
  }

  const user = await User.create({
    name,
    ...(username ? { username } : {}),
    email,
    password,
    isOnline: true,
    lastSeenAt: new Date(),
  });

  const { accessToken, refreshToken, session } = await createSessionForUser(user, {
    userAgent,
    ipAddress,
  });

  return { user, accessToken, refreshToken, session };
};

/**
 * Verifies email/password credentials, creates a persistent server-side session,
 * and issues access + rotating refresh tokens.
 */
export const loginUser = async ({ email, password, userAgent = '', ipAddress = '' }) => {
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  user.isOnline = true;
  user.lastSeenAt = new Date();
  await user.save();

  const { accessToken, refreshToken, session } = await createSessionForUser(user, {
    userAgent,
    ipAddress,
  });

  return { user, accessToken, refreshToken, session };
};

/**
 * Validates and rotates a refresh token, detecting token reuse and enforcing
 * server-side session revocation.
 */
export const refreshUserSession = async ({
  refreshToken,
  userAgent = '',
  ipAddress = '',
}) => {
  if (!refreshToken || typeof refreshToken !== 'string') {
    throw ApiError.unauthorized('Refresh token required', 'REFRESH_TOKEN_REQUIRED');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      const unverified = jwt.decode(refreshToken);
      if (unverified?.sid) {
        await Session.updateOne(
          { _id: unverified.sid, revokedAt: null },
          { $set: { revokedAt: new Date(), revokedReason: 'expired' } }
        ).catch(() => {});
      }
      throw ApiError.unauthorized(
        'Refresh token expired. Please sign in again.',
        'REFRESH_TOKEN_EXPIRED'
      );
    }
    throw ApiError.unauthorized('Invalid refresh token', 'INVALID_REFRESH_TOKEN');
  }

  const session = await Session.findById(decoded.sid);
  if (!session || session.user.toString() !== decoded.sub) {
    throw ApiError.unauthorized('Session not found', 'SESSION_NOT_FOUND');
  }

  if (session.revokedAt || session.expiresAt <= new Date()) {
    if (!session.revokedAt) {
      session.revokedAt = new Date();
      session.revokedReason = 'expired';
      await session.save().catch(() => {});
    }
    throw ApiError.unauthorized(
      'Session has expired or been revoked',
      'SESSION_REVOKED'
    );
  }

  const presentedHash = hashToken(refreshToken);
  if (!timingSafeEqualHex(presentedHash, session.currentTokenHash)) {
    await Session.updateOne(
      { _id: session._id, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: 'token_reuse' } }
    );
    disconnectSessionSockets(session._id.toString());
    throw ApiError.unauthorized(
      'Refresh token reuse detected. Session revoked.',
      'REFRESH_TOKEN_REUSED'
    );
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    await Session.updateOne(
      { _id: session._id, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: 'user_not_found' } }
    );
    throw ApiError.unauthorized(
      'Account associated with this session no longer exists',
      'USER_NOT_FOUND'
    );
  }

  const nextRefreshToken = signRefreshToken(user._id, session._id);
  const nextAccessToken = signAccessToken(user._id, session._id);
  const nextTokenHash = hashToken(nextRefreshToken);
  const nextExpiresAt = new Date(Date.now() + env.refreshCookieMaxAgeMs);

  const updateFields = {
    currentTokenHash: nextTokenHash,
    expiresAt: nextExpiresAt,
    lastUsedAt: new Date(),
  };
  if (userAgent) updateFields.userAgent = sanitizeMeta(userAgent, 300);
  if (ipAddress) updateFields.ipAddress = sanitizeMeta(ipAddress, 100);

  const rotatedSession = await Session.findOneAndUpdate(
    {
      _id: session._id,
      currentTokenHash: presentedHash,
      revokedAt: null,
    },
    { $set: updateFields },
    { new: true }
  );

  if (!rotatedSession) {
    await Session.updateOne(
      { _id: session._id, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: 'token_reuse' } }
    );
    disconnectSessionSockets(session._id.toString());
    throw ApiError.unauthorized(
      'Refresh token reuse detected. Session revoked.',
      'REFRESH_TOKEN_REUSED'
    );
  }

  return {
    user,
    accessToken: nextAccessToken,
    refreshToken: nextRefreshToken,
    session: rotatedSession,
  };
};

/**
 * Revokes the active session identified by refresh cookie or access token on logout.
 */
export const logoutUserSession = async ({ refreshToken, accessToken } = {}) => {
  let sessionId = null;
  let userId = null;

  if (refreshToken && typeof refreshToken === 'string') {
    try {
      const decoded = jwt.verify(refreshToken, env.refreshTokenSecret, {
        ignoreExpiration: true,
      });
      if (decoded?.type === 'refresh' && decoded?.sid) {
        sessionId = decoded.sid;
        userId = decoded.sub || null;
      }
    } catch {
      // Ignore malformed refresh token during logout cleanup
    }
  }

  if (!sessionId && accessToken && typeof accessToken === 'string') {
    try {
      const decoded = verifyAccessTokenIgnoreExpiration(accessToken);
      if (decoded?.sid) {
        sessionId = decoded.sid;
        userId = decoded.sub || null;
      }
    } catch {
      // Ignore malformed access token during logout cleanup
    }
  }

  if (sessionId) {
    await Session.updateOne(
      { _id: sessionId, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: 'logout' } }
    );
    disconnectSessionSockets(sessionId);
  }

  if (userId && !isUserOnline(userId)) {
    await User.updateOne(
      { _id: userId },
      { $set: { isOnline: false, lastSeenAt: new Date() } }
    );
  }
};

/**
 * Revokes all active sessions for a user across all browsers/devices.
 */
export const logoutAllUserSessions = async (userId) => {
  if (!userId) return;

  await Session.updateMany(
    { user: userId, revokedAt: null },
    { $set: { revokedAt: new Date(), revokedReason: 'logout_all' } }
  );
  disconnectUserSockets(userId.toString());

  await User.updateOne(
    { _id: userId },
    { $set: { isOnline: false, lastSeenAt: new Date() } }
  );
};
