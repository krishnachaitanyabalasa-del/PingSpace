import HTTP_STATUS from '../constants/httpStatus.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { broadcastPersistedMessage, emitToUsers } from '../socket/index.js';
import {
  createMessage,
  getConversationMessages,
  getOrCreateDirectConversation,
  listUserConversations,
  markConversationAsRead,
} from '../services/conversation.service.js';

/**
 * GET /api/v1/conversations
 */
export const listConversations = asyncHandler(async (req, res) => {
  const conversations = await listUserConversations(req.user._id);

  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'Conversations retrieved successfully',
      data: { conversations },
      meta: { count: conversations.length },
    })
  );
});

/**
 * POST /api/v1/conversations/direct
 */
export const openDirectConversation = asyncHandler(async (req, res) => {
  const conversation = await getOrCreateDirectConversation({
    currentUserId: req.user._id,
    recipientId: req.body.recipientId,
  });

  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'Direct conversation ready',
      data: { conversation },
    })
  );
});

/**
 * GET /api/v1/conversations/:conversationId/messages
 */
export const listMessages = asyncHandler(async (req, res) => {
  const { limit, before, after } = req.query;
  const result = await getConversationMessages({
    conversationId: req.params.conversationId,
    currentUserId: req.user._id,
    limit,
    before,
    after,
  });

  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'Messages retrieved successfully',
      data: result,
      meta: {
        count: result.messages.length,
        hasMore: result.hasMore,
        nextCursor: result.nextCursor,
        latestCursor: result.latestCursor,
      },
    })
  );
});

/**
 * POST /api/v1/conversations/:conversationId/messages
 */
export const sendMessageHandler = asyncHandler(async (req, res) => {
  const { message, isDuplicate, participantIds } = await createMessage({
    conversationId: req.params.conversationId,
    currentUserId: req.user._id,
    content: req.body.content,
    replyTo: req.body.replyTo,
    clientMessageId: req.body.clientMessageId,
  });

  if (!isDuplicate) {
    await broadcastPersistedMessage({
      conversationId: req.params.conversationId,
      message,
      participantIds,
    });
  }

  res.status(HTTP_STATUS.CREATED).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.CREATED,
      message: 'Message sent successfully',
      data: { message },
    })
  );
});

/**
 * PATCH /api/v1/conversations/:conversationId/read
 */
export const markReadHandler = asyncHandler(async (req, res) => {
  const result = await markConversationAsRead({
    conversationId: req.params.conversationId,
    currentUserId: req.user._id,
  });

  if (result.messageIds.length > 0) {
    emitToUsers(result.participantIds, 'message:read', {
      conversationId: result.conversationId,
      readerId: result.readerId,
      messageIds: result.messageIds,
      readAt: result.readAt,
    });
  }

  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'Conversation marked as read',
      data: {
        conversationId: result.conversationId,
        readAt: result.readAt,
      },
    })
  );
});
