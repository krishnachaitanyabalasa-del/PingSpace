import HTTP_STATUS from '../constants/httpStatus.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { searchUsers, updateUserProfile } from '../services/user.service.js';

/**
 * GET /api/v1/users/profile
 */
export const getMyProfile = asyncHandler(async (req, res) => {
  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'Profile retrieved successfully',
      data: { user: req.user },
    })
  );
});

/**
 * PATCH /api/v1/users/profile
 */
export const updateMyProfile = asyncHandler(async (req, res) => {
  const user = await updateUserProfile(req.user._id, req.body);

  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'Profile updated successfully',
      data: { user },
    })
  );
});

/**
 * GET /api/v1/users/search?q=...
 */
export const searchUsersHandler = asyncHandler(async (req, res) => {
  const { q, limit } = req.query;
  const users = await searchUsers({
    currentUser: req.user,
    query: q,
    limit,
  });

  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'Users retrieved successfully',
      data: { users },
      meta: { count: users.length },
    })
  );
});
