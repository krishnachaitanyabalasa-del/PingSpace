import HTTP_STATUS from '../constants/httpStatus.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { broadcastPersistedMessage } from '../socket/index.js';
import { isUserOnline } from '../socket/socketState.js';
import { assertConversationParticipant } from '../services/conversation.service.js';
import {
  resolvePrivateMediaUrl,
  uploadConversationMedia,
} from '../services/media.service.js';

/**
 * POST /api/v1/conversations/:conversationId/media
 */
export const uploadConversationMediaHandler = asyncHandler(async (req, res) => {
  const conversation = await assertConversationParticipant(
    req.params.conversationId,
    req.user._id
  );

  const onlineRecipients = conversation.participants
    .map((id) => id.toString())
    .filter((pid) => pid !== req.user._id.toString() && isUserOnline(pid));

  const { message, isDuplicate, participantIds, mediaAsset } =
    await uploadConversationMedia({
      conversationId: req.params.conversationId,
      currentUserId: req.user._id,
      file: req.file,
      content: req.body.content || '',
      replyTo: req.body.replyTo,
      clientMessageId: req.body.clientMessageId,
      deliveredToUserIds: onlineRecipients,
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
      message: 'Media uploaded and sent successfully',
      data: { message, media: mediaAsset },
    })
  );
});

/**
 * GET /api/v1/media/:mediaId
 * Private access-controlled media endpoint.
 */
export const accessPrivateMediaHandler = asyncHandler(async (req, res) => {
  const { signedUrl } = await resolvePrivateMediaUrl({
    mediaId: req.params.mediaId,
    currentUserId: req.user._id,
  });

  res.setHeader('Cache-Control', 'private, no-store');
  res.redirect(302, signedUrl);
});
