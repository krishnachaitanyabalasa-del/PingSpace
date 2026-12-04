import apiClient from './apiClient';

export const fetchMyProfile = () => apiClient.get('/users/profile');

export const updateMyProfile = (payload) => apiClient.patch('/users/profile', payload);

export const searchUsers = (q, limit = 20) =>
  apiClient.get('/users/search', { params: { q, limit } });
