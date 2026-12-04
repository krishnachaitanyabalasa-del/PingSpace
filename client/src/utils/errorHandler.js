/**
 * Normalizes Axios, API, or unexpected client errors into a predictable structure.
 */
export const normalizeClientError = (error) => {
  if (error?.response) {
    const { data, status } = error.response;
    return {
      message: data?.message || `Request failed with status ${status}`,
      code: data?.error?.code || 'API_ERROR',
      statusCode: data?.statusCode || status,
      details: data?.error?.details || null,
    };
  }

  if (error?.request) {
    return {
      message: 'Unable to reach PingSpace API server. Ensure the backend is running.',
      code: 'NETWORK_ERROR',
      statusCode: 0,
      details: null,
    };
  }

  return {
    message: error?.message || 'An unexpected client error occurred',
    code: error?.code || 'CLIENT_ERROR',
    statusCode: error?.statusCode || 0,
    details: error?.details || null,
  };
};
