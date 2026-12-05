import axios from 'axios';
import { getAccessToken, refreshAccessToken } from '@/api/authSession';
import { normalizeClientError } from '@/utils/errorHandler';

const PUBLIC_AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

const isPublicAuthRequest = (url = '') =>
  PUBLIC_AUTH_PATHS.some((path) => url === path || url.startsWith(`${path}?`));

const setAuthorizationHeader = (headers, token) => {
  if (!headers) return;
  if (typeof headers.set === 'function') {
    headers.set('Authorization', `Bearer ${token}`);
  } else {
    headers.Authorization = `Bearer ${token}`;
  }
};

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  timeout: 10000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    if (!config._skipAuth && !isPublicAuthRequest(config.url)) {
      const token = getAccessToken();
      if (token) {
        setAuthorizationHeader(config.headers, token);
      }
    }
    return config;
  },
  (error) => Promise.reject(normalizeClientError(error))
);

apiClient.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error?.config;
    const status = error?.response?.status;

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest._skipAuthRetry &&
      !isPublicAuthRequest(originalRequest.url)
    ) {
      originalRequest._retry = true;
      try {
        const { accessToken: nextToken } = await refreshAccessToken();
        setAuthorizationHeader(originalRequest.headers, nextToken);
        return apiClient(originalRequest);
      } catch (refreshError) {
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(normalizeClientError(error));
  }
);

export default apiClient;
