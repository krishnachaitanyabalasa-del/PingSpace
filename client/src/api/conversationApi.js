import apiClient from './apiClient';

export const fetchConversations = () => apiClient.get('/conversations');

export const openDirectConversation = (recipientId) =>
  apiClient.post('/conversations/direct', { recipientId });

export const fetchConversationMessages = (conversationId, params = {}) =>
  apiClient.get(`/conversations/${conversationId}/messages`, { params });

export const sendConversationMessage = (conversationId, payload) =>
  apiClient.post(`/conversations/${conversationId}/messages`, payload);

export const markConversationRead = (conversationId) =>
  apiClient.patch(`/conversations/${conversationId}/read`);
