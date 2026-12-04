import HTTP_STATUS from '../constants/httpStatus.js';
import ApiError from '../utils/ApiError.js';

/**
 * Validates request payloads against a Zod schema and assigns parsed values.
 */
const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || source,
      message: issue.message,
    }));

    return next(
      new ApiError(HTTP_STATUS.UNPROCESSABLE_ENTITY, 'Validation failed', {
        code: 'VALIDATION_ERROR',
        details,
      })
    );
  }

  req[source] = result.data;
  return next();
};

export default validate;
