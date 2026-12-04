/**
 * Wraps an async Express route handler so rejected promises are forwarded to next().
 */
const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

export default asyncHandler;
