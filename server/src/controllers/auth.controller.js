import HTTP_STATUS from '../constants/httpStatus.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { clearAuthCookie, setAuthCookie } from '../utils/jwt.js';
import { loginUser, logoutUser, registerUser } from '../services/auth.service.js';

/**
 * POST /api/v1/auth/register
 */
export const register = asyncHandler(async (req, res) => {
  const { user, token } = await registerUser(req.body);
  setAuthCookie(res, token);

  res.status(HTTP_STATUS.CREATED).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.CREATED,
      message: 'Account registered successfully',
      data: { user, token },
    })
  );
});

/**
 * POST /api/v1/auth/login
 */
export const login = asyncHandler(async (req, res) => {
  const { user, token } = await loginUser(req.body);
  setAuthCookie(res, token);

  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'Signed in successfully',
      data: { user, token },
    })
  );
});

/**
 * POST /api/v1/auth/logout
 */
export const logout = asyncHandler(async (req, res) => {
  await logoutUser(req.user);
  clearAuthCookie(res);

  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'Signed out successfully',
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
