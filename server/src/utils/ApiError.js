import HTTP_STATUS from '../constants/httpStatus.js';

/**
 * Custom operational error class for standardized API error handling.
 */
class ApiError extends Error {
  constructor(
    statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR,
    message = 'Something went wrong',
    { code = 'API_ERROR', details = null, isOperational = true } = {}
  ) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = isOperational;

    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message = 'Bad request', details = null, code = 'BAD_REQUEST') {
    return new ApiError(HTTP_STATUS.BAD_REQUEST, message, { code, details });
  }

  static unauthorized(message = 'Unauthorized', code = 'UNAUTHORIZED') {
    return new ApiError(HTTP_STATUS.UNAUTHORIZED, message, { code });
  }

  static forbidden(message = 'Forbidden', code = 'FORBIDDEN') {
    return new ApiError(HTTP_STATUS.FORBIDDEN, message, { code });
  }

  static notFound(message = 'Resource not found', code = 'NOT_FOUND') {
    return new ApiError(HTTP_STATUS.NOT_FOUND, message, { code });
  }

  static conflict(message = 'Resource conflict', details = null, code = 'CONFLICT') {
    return new ApiError(HTTP_STATUS.CONFLICT, message, { code, details });
  }
}

export default ApiError;
