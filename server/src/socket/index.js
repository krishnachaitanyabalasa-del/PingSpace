import { Server } from 'socket.io';
import env from '../config/env.js';
import { Conversation, User } from '../models/index.js';
import {
  assertConversationParticipant,
  createMessage,
  formatConversationForUser,
  getPopulatedConversationById,
  markAllPendingMessagesDelivered,
  markConversationAsRead,
  markConversationMessagesDelivered,
} from '../services/conversation.service.js';
import { socketAuthMiddleware } from './socketAuth.js';
import {
  addUserSocket,
  getConversationRoom,
  getSessionRoom,
  getUserRoom,
  isUserOnline,
  removeUserSocket,
} from './socketState.js';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
let ioInstance = null;

const safeAck = (ack, payload) => {
  if (typeof ack === 'function') {
    ack(payload);
  }
};

const isValidObjectId = (value) =>
  typeof value === 'string' && OBJECT_ID_REGEX.test(value.trim());

/**
 * Finds unique user IDs of friends and conversation peers to receive presence updates.
 */
const getRelatedPeerIds = async (userId) => {
  const [userDoc, conversations] = await Promise.all([
    User.findById(userId).select('friends').lean(),
    Conversation.find({ participants: userId }).select('participants').lean(),
  ]);

  const peerIds = new Set();
  for (const friendId of userDoc?.friends || []) {
    const id = friendId.toString();
    if (id !== userId) peerIds.add(id);
  }
  for (const conv of conversations) {
    for (const pid of conv.participants || []) {
      const id = pid.toString();
      if (id !== userId) peerIds.add(id);
    }
  }

  return Array.from(peerIds);
};

const emitPresenceToPeers = async (userId, isOnline, lastSeenAt) => {
  if (!ioInstance) return;
  const peerIds = await getRelatedPeerIds(userId);
  if (peerIds.length === 0) return;

  const rooms = peerIds.map((pid) => getUserRoom(pid));
  ioInstance.to(rooms).emit('presence:update', {
    userId,
    isOnline,
    lastSeenAt: lastSeenAt.toISOString(),
  });
};

/**
 * Broadcasts a persisted message and updated conversation state to authorized participants.
 * Uses Socket.IO multi-room dedup and optional excludeSocketId to prevent duplicate events.
 */
export const broadcastPersistedMessage = async ({
  conversationId,
  message,
  participantIds,
  excludeSocketId = null,
}) => {
  if (!ioInstance) return;

  const targetRooms = [
    getConversationRoom(conversationId),
    ...participantIds.map((pid) => getUserRoom(pid)),
  ];

  const emitter = excludeSocketId
    ? ioInstance.to(targetRooms).except(excludeSocketId)
    : ioInstance.to(targetRooms);

  emitter.emit('message:new', {
    conversationId: conversationId.toString(),
    message,
  });

  const populatedConv = await getPopulatedConversationById(conversationId);
  if (populatedConv) {
    for (const pid of participantIds) {
      ioInstance.to(getUserRoom(pid)).emit('conversation:updated', {
        conversation: formatConversationForUser(populatedConv, pid),
      });
    }
  }
};

export const emitToUsers = (userIds, event, payload) => {
  if (!ioInstance || !Array.isArray(userIds) || userIds.length === 0) return;
  const rooms = userIds.map((id) => getUserRoom(id));
  ioInstance.to(rooms).emit(event, payload);
};

export const disconnectSessionSockets = (sessionId) => {
  if (!ioInstance || !sessionId) return;
  ioInstance.in(getSessionRoom(sessionId)).disconnectSockets(true);
};

export const disconnectUserSockets = (userId) => {
  if (!ioInstance || !userId) return;
  ioInstance.in(getUserRoom(userId)).disconnectSockets(true);
};

export const initSocketServer = (httpServer) => {
  if (ioInstance) {
    return ioInstance;
  }

  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.corsOrigins,
      credentials: true,
    },
    pingInterval: 25000,
    pingTimeout: 20000,
  });

  ioInstance.use(socketAuthMiddleware);

  ioInstance.on('connection', async (socket) => {
    const userId = socket.userId;
    const userRoom = getUserRoom(userId);
    const authorizedConversations = new Set();
    const activeTypingConversations = new Set();

    socket.join(userRoom);
    if (socket.sessionId) {
      socket.join(getSessionRoom(socket.sessionId));
    }
    const { isFirstConnection } = addUserSocket(userId, socket.id);

    const ensureAuthorizedConversation = async (conversationId) => {
      if (!isValidObjectId(conversationId)) {
        throw new Error('Invalid conversation ID');
      }
      if (authorizedConversations.has(conversationId)) {
        return true;
      }
      await assertConversationParticipant(conversationId, userId);
      authorizedConversations.add(conversationId);
      return true;
    };

    const handleRestoreRooms = async ({ conversationIds } = {}, ack) => {
      try {
        const validIds = Array.isArray(conversationIds)
          ? [...new Set(conversationIds.filter((id) => isValidObjectId(id)))]
          : [];

        if (validIds.length === 0) {
          safeAck(ack, { ok: true, restoredIds: [] });
          return;
        }

        const authorizedDocs = await Conversation.find({
          _id: { $in: validIds },
          participants: userId,
        })
          .select('_id')
          .lean();

        const restoredIds = [];
        for (const doc of authorizedDocs) {
          const cid = doc._id.toString();
          authorizedConversations.add(cid);
          socket.join(getConversationRoom(cid));
          restoredIds.push(cid);
        }

        safeAck(ack, { ok: true, restoredIds });
      } catch (error) {
        safeAck(ack, { ok: false, message: error.message || 'Unable to restore rooms' });
      }
    };

    const handleJoinConversation = async ({ conversationId } = {}, ack) => {
      try {
        await ensureAuthorizedConversation(conversationId);
        socket.join(getConversationRoom(conversationId));

        const readResult = await markConversationAsRead({
          conversationId,
          currentUserId: userId,
        });

        if (readResult.messageIds.length > 0) {
          const targetRooms = [
            getConversationRoom(conversationId),
            ...readResult.participantIds.map((pid) => getUserRoom(pid)),
          ];
          ioInstance.to(targetRooms).emit('message:read', {
            conversationId: readResult.conversationId,
            readerId: readResult.readerId,
            messageIds: readResult.messageIds,
            readAt: readResult.readAt,
          });
        }

        safeAck(ack, { ok: true, conversationId });
      } catch (error) {
        safeAck(ack, { ok: false, message: error.message || 'Unable to join conversation' });
      }
    };

    const handleLeaveConversation = ({ conversationId } = {}, ack) => {
      if (!isValidObjectId(conversationId)) {
        safeAck(ack, { ok: false, message: 'Invalid conversation ID' });
        return;
      }

      if (activeTypingConversations.has(conversationId)) {
        activeTypingConversations.delete(conversationId);
        socket.to(getConversationRoom(conversationId)).emit('typing:update', {
          conversationId,
          userId,
          userName: socket.user.name,
          isTyping: false,
        });
      }

      socket.leave(getConversationRoom(conversationId));
      safeAck(ack, { ok: true, conversationId });
    };

    const handleSendMessage = async (
      { conversationId, content, replyTo, clientMessageId } = {},
      ack
    ) => {
      try {
        if (!isValidObjectId(conversationId)) {
          throw new Error('Invalid conversation ID');
        }
        const trimmed = typeof content === 'string' ? content.trim() : '';
        if (!trimmed || trimmed.length > 4000) {
          throw new Error('Message must be between 1 and 4000 characters');
        }

        const conversation = await assertConversationParticipant(conversationId, userId);
        authorizedConversations.add(conversationId);

        const onlineRecipients = conversation.participants
          .map((id) => id.toString())
          .filter((pid) => pid !== userId && isUserOnline(pid));

        // Clear sender typing indicator upon sending
        if (activeTypingConversations.has(conversationId)) {
          activeTypingConversations.delete(conversationId);
          socket.to(getConversationRoom(conversationId)).emit('typing:update', {
            conversationId,
            userId,
            userName: socket.user.name,
            isTyping: false,
          });
        }

        // Persist in MongoDB BEFORE broadcasting
        const { message, isDuplicate, participantIds } = await createMessage({
          conversationId,
          currentUserId: userId,
          content: trimmed,
          replyTo: isValidObjectId(replyTo) ? replyTo : undefined,
          clientMessageId:
            typeof clientMessageId === 'string' && clientMessageId.trim()
              ? clientMessageId.trim()
              : undefined,
          deliveredToUserIds: onlineRecipients,
        });

        if (!isDuplicate) {
          await broadcastPersistedMessage({
            conversationId,
            message,
            participantIds,
            excludeSocketId: socket.id,
          });
        }

        safeAck(ack, { ok: true, message, isDuplicate });
      } catch (error) {
        safeAck(ack, { ok: false, message: error.message || 'Failed to send message' });
      }
    };

    const handleMarkDelivered = async ({ conversationId, messageIds } = {}, ack) => {
      try {
        await ensureAuthorizedConversation(conversationId);
        const result = await markConversationMessagesDelivered({
          conversationId,
          recipientId: userId,
          messageIds,
        });

        if (result.messageIds.length > 0) {
          const targetRooms = [
            getConversationRoom(conversationId),
            ...result.participantIds.map((pid) => getUserRoom(pid)),
          ];
          ioInstance.to(targetRooms).emit('message:delivered', {
            conversationId: result.conversationId,
            recipientId: result.recipientId,
            messageIds: result.messageIds,
            deliveredAt: result.deliveredAt,
          });
        }

        safeAck(ack, { ok: true });
      } catch (error) {
        safeAck(ack, { ok: false, message: error.message });
      }
    };

    const handleMarkRead = async ({ conversationId } = {}, ack) => {
      try {
        await ensureAuthorizedConversation(conversationId);
        const result = await markConversationAsRead({
          conversationId,
          currentUserId: userId,
        });

        if (result.messageIds.length > 0) {
          const targetRooms = [
            getConversationRoom(conversationId),
            ...result.participantIds.map((pid) => getUserRoom(pid)),
          ];
          ioInstance.to(targetRooms).emit('message:read', {
            conversationId: result.conversationId,
            readerId: result.readerId,
            messageIds: result.messageIds,
            readAt: result.readAt,
          });
        }

        safeAck(ack, { ok: true });
      } catch (error) {
        safeAck(ack, { ok: false, message: error.message });
      }
    };

    const handleTypingStart = async ({ conversationId } = {}) => {
      try {
        await ensureAuthorizedConversation(conversationId);
        activeTypingConversations.add(conversationId);
        socket.to(getConversationRoom(conversationId)).emit('typing:update', {
          conversationId,
          userId,
          userName: socket.user.name,
          isTyping: true,
        });
      } catch {
        // Ignore unauthorized or invalid typing triggers
      }
    };

    const handleTypingStop = ({ conversationId } = {}) => {
      if (!isValidObjectId(conversationId)) return;
      if (activeTypingConversations.has(conversationId)) {
        activeTypingConversations.delete(conversationId);
      }
      socket.to(getConversationRoom(conversationId)).emit('typing:update', {
        conversationId,
        userId,
        userName: socket.user.name,
        isTyping: false,
      });
    };

    const handleDisconnect = async () => {
      // Clear any active typing indicators held by this socket
      for (const convId of activeTypingConversations) {
        socket.to(getConversationRoom(convId)).emit('typing:update', {
          conversationId: convId,
          userId,
          userName: socket.user.name,
          isTyping: false,
        });
      }
      activeTypingConversations.clear();
      authorizedConversations.clear();

      const { isLastConnection } = removeUserSocket(userId, socket.id);
      if (isLastConnection) {
        try {
          const now = new Date();
          await User.updateOne(
            { _id: userId },
            { $set: { isOnline: false, lastSeenAt: now } }
          );
          await emitPresenceToPeers(userId, false, now);
        } catch (error) {
          console.error('[Socket] Disconnect presence error:', error.message);
        }
      }

      socket.removeAllListeners();
    };

    socket.on('conversations:restore', handleRestoreRooms);
    socket.on('conversation:join', handleJoinConversation);
    socket.on('conversation:leave', handleLeaveConversation);
    socket.on('message:send', handleSendMessage);
    socket.on('message:delivered', handleMarkDelivered);
    socket.on('message:read', handleMarkRead);
    socket.on('typing:start', handleTypingStart);
    socket.on('typing:stop', handleTypingStop);
    socket.on('disconnect', handleDisconnect);

    // Mark user online and flush pending delivery receipts after registering listeners synchronously
    try {
      const now = new Date();
      if (isFirstConnection) {
        await User.updateOne({ _id: userId }, { $set: { isOnline: true, lastSeenAt: now } });
        await emitPresenceToPeers(userId, true, now);
      }

      const deliveryUpdates = await markAllPendingMessagesDelivered(userId);
      for (const update of deliveryUpdates) {
        const targetRooms = [
          getConversationRoom(update.conversationId),
          ...update.participantIds.map((pid) => getUserRoom(pid)),
        ];
        ioInstance.to(targetRooms).emit('message:delivered', {
          conversationId: update.conversationId,
          recipientId: update.recipientId,
          messageIds: update.messageIds,
          deliveredAt: update.deliveredAt,
        });
      }
    } catch (error) {
      console.error('[Socket] Connection hydration error:', error.message);
    }
  });

  return ioInstance;
};

export const closeSocketServer = async () => {
  if (!ioInstance) return;
  await new Promise((resolve) => {
    ioInstance.close(() => resolve());
  });
  ioInstance = null;
};

export const getIO = () => ioInstance;
