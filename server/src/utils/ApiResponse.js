/**
 * Standardized API success payload wrapper.
 */
class ApiResponse {
  constructor({ statusCode = 200, message = 'Success', data = null, meta = null }) {
    this.success = statusCode < 400;
    this.statusCode = statusCode;
    this.message = message;
    this.data = data;
    if (meta !== null) {
      this.meta = meta;
    }
    this.timestamp = new Date().toISOString();
  }
}

export default ApiResponse;
