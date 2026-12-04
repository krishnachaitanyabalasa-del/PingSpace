import {
  Conversation,
  CONVERSATION_TYPES,
  Message,
  MESSAGE_TYPES,
  User,
} from '../models/index.js';
import ApiError from '../utils/ApiError.js';

const PUBLIC_USER_FIELDS = 'name username email profilePicture bio isOnline lastSeenAt';

const getUnreadCountForUser = (unreadCounts, userIdStr) => {
  if (!unreadCounts) return 0;
  if (typeof unreadCounts.get === 'function') {
    return unreadCounts.get(userIdStr) || 0;
  }
  return unreadCounts[userIdStr] || 0;
};

export const formatConversationForUser = (conversation, currentUserId) => {
  const userIdStr = currentUserId.toString();
  const obj =
    typeof conversation.toJSON === 'function' ? conversation.toJSON() : { ...conversation };

  const participants = Array.isArray(obj.participants) ? obj.participants : [];
  const otherParticipant =
    obj.type === CONVERSATION_TYPES.DIRECT
      ? participants.find((p) => (p._id || p).toString() !== userIdStr) || null
      : null;

  return {
    ...obj,
    unreadCount: getUnreadCountForUser(conversation.unreadCounts || obj.unreadCounts, userIdStr),
    otherParticipant,
  };
};

const populateConversation = (query) =>
  query.populate([
    { path: 'participants', select: PUBLIC_USER_FIELDS },
    {
      path: 'lastMessage',
      populate: { path: 'sender', select: PUBLIC_USER_FIELDS },
    },
  ]);

const populateMessage = (query) =>
  query.populate('sender', PUBLIC_USER_FIELDS).populate({
    path: 'replyTo',
    select: 'content sender messageType createdAt',
    populate: { path: 'sender', select: PUBLIC_USER_FIELDS },
  });

export const assertConversationParticipant = async (conversationId, userId) => {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    throw ApiError.notFound('Conversation not found', 'CONVERSATION_NOT_FOUND');
  }

  const isMember = conversation.participants.some(
    (participantId) => participantId.toString() === userId.toString()
  );
  if (!isMember) {
    throw ApiError.forbidden(
      'You are not a participant in this conversation',
      'NOT_CONVERSATION_PARTICIPANT'
    );
  }

  return conversation;
};

/**
 * Lists all conversations for currentUser sorted by most recent activity.
 */
export const listUserConversations = async (currentUserId) => {
  const conversations = await populateConversation(
    Conversation.find({ participants: currentUserId }).sort({ lastMessageAt: -1 })
  ).lean();

  return conversations.map((conv) => formatConversationForUser(conv, currentUserId));
};

/**
 * Fetches a single populated conversation document (lean) for broadcasting updates.
 */
export const getPopulatedConversationById = async (conversationId) =>
  populateConversation(Conversation.findById(conversationId)).lean();

/**
 * Finds or creates a canonical 1:1 direct conversation between currentUser and recipientId.
 */
export const getOrCreateDirectConversation = async ({ currentUserId, recipientId }) => {
  if (currentUserId.toString() === recipientId.toString()) {
    throw ApiError.badRequest(
      'You cannot start a conversation with yourself',
      { field: 'recipientId' },
      'SELF_CONVERSATION'
    );
  }

  const recipient = await User.findById(recipientId).select(PUBLIC_USER_FIELDS).lean();
  if (!recipient) {
    throw ApiError.notFound('Recipient user not found', 'USER_NOT_FOUND');
  }

  const sortedIds = [currentUserId.toString(), recipientId.toString()].sort();
  const directKey = `${sortedIds[0]}:${sortedIds[1]}`;

  let conversation = await populateConversation(Conversation.findOne({ directKey })).lean();

  if (!conversation) {
    try {
      const created = await Conversation.create({
        type: CONVERSATION_TYPES.DIRECT,
        participants: [currentUserId, recipientId],
        directKey,
        createdBy: currentUserId,
        lastMessageAt: new Date(),
      });
      conversation = await populateConversation(Conversation.findById(created._id)).lean();
    } catch (error) {
      if (error.code === 11000) {
        conversation = await populateConversation(Conversation.findOne({ directKey })).lean();
      } else {
        throw error;
      }
    }
  }

  return formatConversationForUser(conversation, currentUserId);
};

/**
 * Marks all unread messages in a conversation as delivered + read by currentUserId.
 */
export const markConversationAsRead = async ({ conversationId, currentUserId }) => {
  const conversation = await assertConversationParticipant(conversationId, currentUserId);
  const now = new Date();

  const unreadMessages = await Message.find({
    conversation: conversationId,
    deletedAt: null,
    sender: { $ne: currentUserId },
    'readBy.user': { $ne: currentUserId },
  })
    .select('_id')
    .lean();

  const messageIds = unreadMessages.map((m) => m._id.toString());

  await Promise.all([
    messageIds.length > 0
      ? Message.updateMany(
          { _id: { $in: messageIds } },
          {
            $addToSet: {
              readBy: { user: currentUserId, readAt: now },
              deliveredTo: { user: currentUserId, deliveredAt: now },
            },
          }
        )
      : Promise.resolve(),
    Conversation.updateOne(
      { _id: conversation._id },
      { $set: { [`unreadCounts.${currentUserId.toString()}`]: 0 } }
    ),
  ]);

  return {
    conversationId: conversation._id.toString(),
    readerId: currentUserId.toString(),
    messageIds,
    readAt: now.toISOString(),
    participantIds: conversation.participants.map((id) => id.toString()),
  };
};

/**
 * Marks specific or all undelivered messages in a conversation as delivered to recipientId.
 */
export const markConversationMessagesDelivered = async ({
  conversationId,
  recipientId,
  messageIds,
}) => {
  const conversation = await assertConversationParticipant(conversationId, recipientId);
  const now = new Date();

  const filter = {
    conversation: conversationId,
    deletedAt: null,
    sender: { $ne: recipientId },
    'deliveredTo.user': { $ne: recipientId },
  };
  if (Array.isArray(messageIds) && messageIds.length > 0) {
    filter._id = { $in: messageIds };
  }

  const pending = await Message.find(filter).select('_id').lean();
  const updatedIds = pending.map((m) => m._id.toString());

  if (updatedIds.length > 0) {
    await Message.updateMany(
      { _id: { $in: updatedIds } },
      { $addToSet: { deliveredTo: { user: recipientId, deliveredAt: now } } }
    );
  }

  return {
    conversationId: conversation._id.toString(),
    recipientId: recipientId.toString(),
    messageIds: updatedIds,
    deliveredAt: now.toISOString(),
    participantIds: conversation.participants.map((id) => id.toString()),
  };
};

/**
 * Marks all pending messages across all of a user's conversations as delivered when they connect.
 */
export const markAllPendingMessagesDelivered = async (userId) => {
  const conversations = await Conversation.find({ participants: userId })
    .select('_id participants')
    .lean();

  if (conversations.length === 0) return [];

  const convIds = conversations.map((c) => c._id);
  const now = new Date();

  const pending = await Message.find({
    conversation: { $in: convIds },
    deletedAt: null,
    sender: { $ne: userId },
    'deliveredTo.user': { $ne: userId },
  })
    .select('_id conversation')
    .lean();

  if (pending.length === 0) return [];

  await Message.updateMany(
    { _id: { $in: pending.map((m) => m._id) } },
    { $addToSet: { deliveredTo: { user: userId, deliveredAt: now } } }
  );

  const byConversation = new Map();
  for (const msg of pending) {
    const cid = msg.conversation.toString();
    if (!byConversation.has(cid)) byConversation.set(cid, []);
    byConversation.get(cid).push(msg._id.toString());
  }

  const convMap = new Map(conversations.map((c) => [c._id.toString(), c]));
  const updates = [];
  for (const [cid, messageIds] of byConversation.entries()) {
    const conv = convMap.get(cid);
    updates.push({
      conversationId: cid,
      recipientId: userId.toString(),
      messageIds,
      deliveredAt: now.toISOString(),
      participantIds: conv.participants.map((id) => id.toString()),
    });
  }

  return updates;
};

/**
 * Retrieves paginated messages for a conversation in chronological order and clears unread count.
 */
export const getConversationMessages = async ({
  conversationId,
  currentUserId,
  limit = 50,
  before,
}) => {
  await assertConversationParticipant(conversationId, currentUserId);

  const filter = {
    conversation: conversationId,
    deletedAt: null,
  };

  if (before) {
    filter.createdAt = { $lt: new Date(before) };
  }

  const rows = await populateMessage(
    Message.find(filter).sort({ createdAt: -1 }).limit(limit + 1)
  ).lean();

  const hasMore = rows.length > limit;
  const messages = (hasMore ? rows.slice(0, limit) : rows).reverse();

  await markConversationAsRead({ conversationId, currentUserId });

  return { messages, hasMore };
};

/**
 * Persists a new message in MongoDB with idempotent clientMessageId handling and unread updates.
 */
export const createMessage = async ({
  conversationId,
  currentUserId,
  content,
  replyTo,
  clientMessageId,
  deliveredToUserIds = [],
}) => {
  const conversation = await assertConversationParticipant(conversationId, currentUserId);
  const participantIds = conversation.participants.map((id) => id.toString());

  if (clientMessageId) {
    const existing = await populateMessage(
      Message.findOne({
        conversation: conversationId,
        sender: currentUserId,
        clientMessageId,
      })
    ).lean();

    if (existing) {
      return {
        message: existing,
        isDuplicate: true,
        participantIds,
      };
    }
  }

  if (replyTo) {
    const parentMessage = await Message.findOne({
      _id: replyTo,
      conversation: conversationId,
      deletedAt: null,
    }).lean();
    if (!parentMessage) {
      throw ApiError.notFound('Referenced reply message not found', 'REPLY_NOT_FOUND');
    }
  }

  const now = new Date();
  const initialDelivered = deliveredToUserIds
    .filter((id) => id.toString() !== currentUserId.toString())
    .map((id) => ({ user: id, deliveredAt: now }));

  let created;
  try {
    created = await Message.create({
      conversation: conversationId,
      sender: currentUserId,
      content,
      messageType: MESSAGE_TYPES.TEXT,
      replyTo: replyTo || null,
      ...(clientMessageId ? { clientMessageId } : {}),
      deliveredTo: initialDelivered,
      readBy: [{ user: currentUserId, readAt: now }],
    });
  } catch (error) {
    if (error.code === 11000 && clientMessageId) {
      const existing = await populateMessage(
        Message.findOne({
          conversation: conversationId,
          sender: currentUserId,
          clientMessageId,
        })
      ).lean();
      if (existing) {
        return {
          message: existing,
          isDuplicate: true,
          participantIds,
        };
      }
    }
    throw error;
  }

  const unreadIncrements = {};
  for (const pid of participantIds) {
    if (pid !== currentUserId.toString()) {
      unreadIncrements[`unreadCounts.${pid}`] = 1;
    }
  }

  await Conversation.updateOne(
    { _id: conversationId },
    {
      $set: {
        lastMessage: created._id,
        lastMessageAt: now,
        [`unreadCounts.${currentUserId.toString()}`]: 0,
      },
      ...(Object.keys(unreadIncrements).length > 0 ? { $inc: unreadIncrements } : {}),
    }
  );

  const populatedMessage = await populateMessage(Message.findById(created._id)).lean();

  return {
    message: populatedMessage,
    isDuplicate: false,
    participantIds,
  };
};
