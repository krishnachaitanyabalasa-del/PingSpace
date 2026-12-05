import env from '../config/env.js';
import HTTP_STATUS from '../constants/httpStatus.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { clearAuthCookies, setAuthCookies } from '../utils/jwt.js';
import {
  loginUser,
  logoutAllUserSessions,
  logoutUserSession,
  refreshUserSession,
  registerUser,
} from '../services/auth.service.js';

const getClientMeta = (req) => ({
  userAgent: req.get('user-agent') || '',
  ipAddress: req.ip || '',
});

const extractBearerToken = (req) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim() || null;
  }
  return null;
};

const setNoStoreHeaders = (res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
};

/**
 * POST /api/v1/auth/register
 */
export const register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await registerUser({
    ...req.body,
    ...getClientMeta(req),
  });

  setAuthCookies(res, { refreshToken, accessToken }, req);
  setNoStoreHeaders(res);

  res.status(HTTP_STATUS.CREATED).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.CREATED,
      message: 'Account registered successfully',
      data: { user, accessToken },
    })
  );
});

/**
 * POST /api/v1/auth/login
 */
export const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await loginUser({
    ...req.body,
    ...getClientMeta(req),
  });

  setAuthCookies(res, { refreshToken, accessToken }, req);
  setNoStoreHeaders(res);

  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'Signed in successfully',
      data: { user, accessToken },
    })
  );
});

/**
 * POST /api/v1/auth/refresh
 */
export const refresh = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.[env.refreshCookieName];

  try {
    const {
      user,
      accessToken,
      refreshToken: nextRefreshToken,
    } = await refreshUserSession({
      refreshToken,
      ...getClientMeta(req),
    });

    setAuthCookies(res, { refreshToken: nextRefreshToken, accessToken }, req);
    setNoStoreHeaders(res);

    res.status(HTTP_STATUS.OK).json(
      new ApiResponse({
        statusCode: HTTP_STATUS.OK,
        message: 'Session refreshed successfully',
        data: { user, accessToken },
      })
    );
  } catch (error) {
    clearAuthCookies(res, req);
    setNoStoreHeaders(res);
    throw error;
  }
});

/**
 * POST /api/v1/auth/logout
 */
export const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.[env.refreshCookieName];
  const accessToken = extractBearerToken(req);

  await logoutUserSession({ refreshToken, accessToken });
  clearAuthCookies(res, req);
  setNoStoreHeaders(res);

  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'Signed out successfully',
      data: null,
    })
  );
});

/**
 * POST /api/v1/auth/logout-all
 */
export const logoutAll = asyncHandler(async (req, res) => {
  await logoutAllUserSessions(req.user._id);
  clearAuthCookies(res, req);
  setNoStoreHeaders(res);

  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'Signed out of all sessions successfully',
      data: null,
    })
  );
});

/**
 * GET /api/v1/auth/me
 */
export const getCurrentUser = asyncHandler(async (req, res) => {
  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'Active session verified',
      data: { user: req.user },
    })
  );
});
