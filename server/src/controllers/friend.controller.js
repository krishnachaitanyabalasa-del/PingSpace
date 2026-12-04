import HTTP_STATUS from '../constants/httpStatus.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { emitToUsers } from '../socket/index.js';
import {
  acceptFriendRequest,
  cancelFriendRequest,
  getFriendsList,
  getIncomingRequests,
  getOutgoingRequests,
  rejectFriendRequest,
  removeFriend,
  sendFriendRequest,
} from '../services/friend.service.js';

/**
 * GET /api/v1/friends
 */
export const listFriends = asyncHandler(async (req, res) => {
  const friends = await getFriendsList(req.user._id);

  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'Friends retrieved successfully',
      data: { friends },
      meta: { count: friends.length },
    })
  );
});

/**
 * GET /api/v1/friends/requests/incoming
 */
export const listIncomingRequests = asyncHandler(async (req, res) => {
  const requests = await getIncomingRequests(req.user._id);

  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'Incoming friend requests retrieved successfully',
      data: { requests },
      meta: { count: requests.length },
    })
  );
});

/**
 * GET /api/v1/friends/requests/outgoing
 */
export const listOutgoingRequests = asyncHandler(async (req, res) => {
  const requests = await getOutgoingRequests(req.user._id);

  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'Outgoing friend requests retrieved successfully',
      data: { requests },
      meta: { count: requests.length },
    })
  );
});

/**
 * POST /api/v1/friends/requests
 */
export const createFriendRequest = asyncHandler(async (req, res) => {
  const request = await sendFriendRequest({
    senderUser: req.user,
    receiverId: req.body.receiverId,
  });

  const actorId = req.user._id.toString();
  const receiverId = req.body.receiverId.toString();
  if (receiverId !== actorId) {
    emitToUsers([receiverId], 'friend:update', {
      action: 'request_received',
      actorId,
      fromUserId: actorId,
      fromUserName: req.user.name,
      request: request.toJSON ? request.toJSON() : request,
    });
  }

  res.status(HTTP_STATUS.CREATED).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.CREATED,
      message: 'Friend request sent successfully',
      data: { request },
    })
  );
});

/**
 * PATCH /api/v1/friends/requests/:requestId/accept
 */
export const acceptRequest = asyncHandler(async (req, res) => {
  const request = await acceptFriendRequest({
    requestId: req.params.requestId,
    currentUserId: req.user._id,
  });

  const actorId = req.user._id.toString();
  const senderId = request.sender?._id?.toString() || request.sender?.toString();
  if (senderId && senderId !== actorId) {
    emitToUsers([senderId], 'friend:update', {
      action: 'request_accepted',
      actorId,
      byUserId: actorId,
      byUserName: req.user.name,
      friend: request.receiver,
      request: request.toJSON ? request.toJSON() : request,
    });
  }

  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'Friend request accepted',
      data: { request },
    })
  );
});

/**
 * PATCH /api/v1/friends/requests/:requestId/reject
 */
export const rejectRequest = asyncHandler(async (req, res) => {
  const request = await rejectFriendRequest({
    requestId: req.params.requestId,
    currentUserId: req.user._id,
  });

  const actorId = req.user._id.toString();
  const senderId = request.sender?._id?.toString() || request.sender?.toString();
  if (senderId && senderId !== actorId) {
    emitToUsers([senderId], 'friend:update', {
      action: 'request_rejected',
      actorId,
      byUserId: actorId,
      byUserName: req.user.name,
      request: request.toJSON ? request.toJSON() : request,
    });
  }

  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'Friend request rejected',
      data: { request },
    })
  );
});

/**
 * DELETE /api/v1/friends/requests/:requestId
 */
export const cancelRequest = asyncHandler(async (req, res) => {
  const request = await cancelFriendRequest({
    requestId: req.params.requestId,
    currentUserId: req.user._id,
  });

  const actorId = req.user._id.toString();
  const receiverId = request.receiver?.toString();
  if (receiverId && receiverId !== actorId) {
    emitToUsers([receiverId], 'friend:update', {
      action: 'request_cancelled',
      actorId,
      requestId: request._id.toString(),
      senderId: actorId,
    });
  }

  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'Friend request cancelled',
      data: { request },
    })
  );
});

/**
 * DELETE /api/v1/friends/:friendId
 */
export const unfriendUser = asyncHandler(async (req, res) => {
  await removeFriend({
    currentUser: req.user,
    friendId: req.params.friendId,
  });

  const actorId = req.user._id.toString();
  const friendId = req.params.friendId.toString();
  if (friendId !== actorId) {
    emitToUsers([friendId], 'friend:update', {
      action: 'friend_removed',
      actorId,
      friendId: actorId,
      byUserName: req.user.name,
    });
  }

  res.status(HTTP_STATUS.OK).json(
    new ApiResponse({
      statusCode: HTTP_STATUS.OK,
      message: 'Friend removed successfully',
      data: null,
    })
  );
});
