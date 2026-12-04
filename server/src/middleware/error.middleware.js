import env from '../config/env.js';
import HTTP_STATUS from '../constants/httpStatus.js';
import ApiError from '../utils/ApiError.js';

/**
 * Normalizes framework, database, and unexpected errors into an ApiError instance.
 */
const normalizeError = (err) => {
  if (err instanceof ApiError) {
    return err;
  }

  // Malformed JSON request body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return ApiError.badRequest('Malformed JSON payload', null, 'INVALID_JSON');
  }

  // Oversized JSON / URL-encoded body
  if (err.type === 'entity.too.large' || err.status === 413) {
    return new ApiError(413, 'Request payload exceeds the maximum allowed size', {
      code: 'PAYLOAD_TOO_LARGE',
    });
  }

  // Mongoose invalid ObjectId / cast failure
  if (err.name === 'CastError') {
    return ApiError.badRequest(
      `Invalid value for ${err.path}`,
      { path: err.path, value: err.value },
      'INVALID_ID'
    );
  }

  // Mongoose schema validation failure
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return new ApiError(HTTP_STATUS.UNPROCESSABLE_ENTITY, 'Validation failed', {
      code: 'VALIDATION_ERROR',
      details,
    });
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    const fields = Object.keys(err.keyValue || {});
    return ApiError.conflict(
      `Duplicate value for field(s): ${fields.join(', ') || 'unknown'}`,
      err.keyValue || null,
      'DUPLICATE_KEY'
    );
  }

  // Multer upload errors (e.g. > 50 MB)
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return new ApiError(413, 'File exceeds the 50 MB maximum size limit', {
        code: 'FILE_TOO_LARGE',
        details: { maxSizeBytes: 50 * 1024 * 1024 },
      });
    }
    return ApiError.badRequest(err.message || 'File upload failed', null, 'UPLOAD_ERROR');
  }

  // JWT errors
  if (err.name === 'TokenExpiredError') {
    return ApiError.unauthorized('Session expired. Please sign in again.', 'TOKEN_EXPIRED');
  }

  if (err.name === 'JsonWebTokenError') {
    return ApiError.unauthorized('Invalid authentication token', 'INVALID_TOKEN');
  }

  return new ApiError(
    err.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR,
    err.message || 'Internal server error',
    {
      code: err.code || 'INTERNAL_SERVER_ERROR',
      isOperational: false,
    }
  );
};

/**
 * Centralized Express error-handling middleware.
 */
const errorHandler = (err, req, res, _next) => {
  const normalized = normalizeError(err);

  if (!normalized.isOperational || env.isDev) {
    console.error(
      `[Error] ${req.method} ${req.originalUrl} -> ${normalized.statusCode} (${normalized.code}): ${normalized.message}`
    );
  }

  const payload = {
    success: false,
    statusCode: normalized.statusCode,
    message:
      env.isProd && !normalized.isOperational
        ? 'Internal server error'
        : normalized.message,
    error: {
      code: normalized.code,
      ...(normalized.details ? { details: normalized.details } : {}),
      ...(env.isDev && err.stack ? { stack: err.stack } : {}),
    },
    timestamp: new Date().toISOString(),
  };

  res.status(normalized.statusCode).json(payload);
};

export default errorHandler;
