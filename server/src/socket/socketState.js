const userSockets = new Map();

export const getUserRoom = (userId) => `user:${userId.toString()}`;

export const getSessionRoom = (sessionId) => `session:${sessionId.toString()}`;

export const getConversationRoom = (conversationId) =>
  `conversation:${conversationId.toString()}`;

export const addUserSocket = (userId, socketId) => {
  const key = userId.toString();
  let set = userSockets.get(key);
  if (!set) {
    set = new Set();
    userSockets.set(key, set);
  }
  const wasEmpty = set.size === 0;
  set.add(socketId);
  return {
    isFirstConnection: wasEmpty,
    connectionCount: set.size,
  };
};

export const removeUserSocket = (userId, socketId) => {
  const key = userId.toString();
  const set = userSockets.get(key);
  if (!set) {
    return { isLastConnection: true, connectionCount: 0 };
  }

  set.delete(socketId);
  if (set.size === 0) {
    userSockets.delete(key);
    return { isLastConnection: true, connectionCount: 0 };
  }

  return { isLastConnection: false, connectionCount: set.size };
};

export const isUserOnline = (userId) => {
  const set = userSockets.get(userId.toString());
  return Boolean(set && set.size > 0);
};

export const getOnlineUserIds = () => Array.from(userSockets.keys());
