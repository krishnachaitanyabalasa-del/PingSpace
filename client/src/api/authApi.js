import apiClient from './apiClient';
import { performLogoutRequest, refreshAccessToken } from './authSession';

export const registerUser = (payload) => apiClient.post('/auth/register', payload);

export const loginUser = (payload) => apiClient.post('/auth/login', payload);

export const logoutUser = () => performLogoutRequest();

export const logoutAllSessions = () => apiClient.post('/auth/logout-all');

export const refreshSession = (options) => refreshAccessToken(options);

export const fetchCurrentUser = () => apiClient.get('/auth/me');
