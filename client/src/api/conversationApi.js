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

export const uploadConversationMedia = (
  conversationId,
  { file, content = '', replyTo, clientMessageId, onUploadProgress }
) => {
  const formData = new FormData();
  formData.append('file', file);
  if (content) formData.append('content', content);
  if (replyTo) formData.append('replyTo', replyTo);
  if (clientMessageId) formData.append('clientMessageId', clientMessageId);

  return apiClient.post(`/conversations/${conversationId}/media`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
    onUploadProgress: (event) => {
      if (!onUploadProgress || !event.total) return;
      const percent = Math.min(100, Math.round((event.loaded * 100) / event.total));
      onUploadProgress(percent);
    },
  });
};
