import apiClient from './apiClient';

export const fetchFriends = () => apiClient.get('/friends');

export const fetchIncomingRequests = () => apiClient.get('/friends/requests/incoming');

export const fetchOutgoingRequests = () => apiClient.get('/friends/requests/outgoing');

export const sendFriendRequest = (receiverId) =>
  apiClient.post('/friends/requests', { receiverId });

export const acceptFriendRequest = (requestId) =>
  apiClient.patch(`/friends/requests/${requestId}/accept`);

export const rejectFriendRequest = (requestId) =>
  apiClient.patch(`/friends/requests/${requestId}/reject`);

export const cancelFriendRequest = (requestId) =>
  apiClient.delete(`/friends/requests/${requestId}`);

export const removeFriend = (friendId) =>
  apiClient.delete(`/friends/${friendId}`);
