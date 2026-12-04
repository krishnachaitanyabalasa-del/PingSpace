import apiClient from './apiClient';

/**
 * Queries the backend health endpoint to verify API and MongoDB connectivity.
 */
export const fetchHealthStatus = () => apiClient.get('/health');

/**
 * Hits a non-existent endpoint to verify centralized backend/frontend error handling.
 */
export const probeNotFoundError = () => apiClient.get('/health/non-existent-route');
