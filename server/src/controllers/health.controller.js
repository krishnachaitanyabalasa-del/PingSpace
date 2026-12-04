import HTTP_STATUS from '../constants/httpStatus.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getHealthStatus } from '../services/health.service.js';

/**
 * GET /api/v1/health
 * Returns API and MongoDB connection health status.
 */
export const checkHealth = asyncHandler(async (_req, res) => {
  const health = getHealthStatus();

  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'PingSpace API is operational',
      data: health,
    })
  );
});
