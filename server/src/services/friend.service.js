import { FriendRequest, FRIEND_REQUEST_STATUS, User } from '../models/index.js';
import ApiError from '../utils/ApiError.js';

const PUBLIC_USER_FIELDS = 'name username email profilePicture bio isOnline lastSeenAt';

/**
 * Sends a friend request from senderUser to receiverId, guarding against self/duplicate/existing friendship.
 */
export const sendFriendRequest = async ({ senderUser, receiverId }) => {
  if (senderUser._id.toString() === receiverId.toString()) {
    throw ApiError.badRequest(
      'You cannot send a friend request to yourself',
      { field: 'receiverId' },
      'SELF_FRIEND_REQUEST'
    );
  }

  const receiver = await User.findById(receiverId).select(PUBLIC_USER_FIELDS);
  if (!receiver) {
    throw ApiError.notFound('Target user not found', 'USER_NOT_FOUND');
  }

  const alreadyFriends = (senderUser.friends || []).some(
    (friendId) => friendId.toString() === receiverId.toString()
  );
  if (alreadyFriends) {
    throw ApiError.conflict(
      'You are already friends with this user',
      null,
      'ALREADY_FRIENDS'
    );
  }

  const existingPending = await FriendRequest.findOne({
    status: FRIEND_REQUEST_STATUS.PENDING,
    $or: [
      { sender: senderUser._id, receiver: receiverId },
      { sender: receiverId, receiver: senderUser._id },
    ],
  }).lean();

  if (existingPending) {
    if (existingPending.sender.toString() === senderUser._id.toString()) {
      throw ApiError.conflict(
        'Friend request already sent to this user',
        { requestId: existingPending._id },
        'DUPLICATE_REQUEST'
      );
    }

    throw ApiError.conflict(
      'This user has already sent you a friend request',
      { requestId: existingPending._id },
      'INCOMING_REQUEST_EXISTS'
    );
  }

  const created = await FriendRequest.create({
    sender: senderUser._id,
    receiver: receiverId,
    status: FRIEND_REQUEST_STATUS.PENDING,
  });

  return created.populate([
    { path: 'sender', select: PUBLIC_USER_FIELDS },
    { path: 'receiver', select: PUBLIC_USER_FIELDS },
  ]);
};

export const getIncomingRequests = async (userId) =>
  FriendRequest.find({
    receiver: userId,
    status: FRIEND_REQUEST_STATUS.PENDING,
  })
    .populate('sender', PUBLIC_USER_FIELDS)
    .sort({ createdAt: -1 })
    .lean();

export const getOutgoingRequests = async (userId) =>
  FriendRequest.find({
    sender: userId,
    status: FRIEND_REQUEST_STATUS.PENDING,
  })
    .populate('receiver', PUBLIC_USER_FIELDS)
    .sort({ createdAt: -1 })
    .lean();

export const getFriendsList = async (userId) => {
  const user = await User.findById(userId)
    .populate({
      path: 'friends',
      select: PUBLIC_USER_FIELDS,
      options: { sort: { name: 1 } },
    })
    .lean();

  if (!user) {
    throw ApiError.notFound('User account not found', 'USER_NOT_FOUND');
  }

  return user.friends || [];
};

/**
 * Accepts a pending incoming friend request and creates a bidirectional friendship.
 */
export const acceptFriendRequest = async ({ requestId, currentUserId }) => {
  const request = await FriendRequest.findById(requestId);
  if (!request) {
    throw ApiError.notFound('Friend request not found', 'REQUEST_NOT_FOUND');
  }

  if (!request.receiver.equals(currentUserId)) {
    throw ApiError.forbidden(
      'Only the recipient can accept this friend request',
      'NOT_REQUEST_RECEIVER'
    );
  }

  if (request.status !== FRIEND_REQUEST_STATUS.PENDING) {
    throw ApiError.badRequest(
      `Cannot accept a friend request that is already ${request.status}`,
      null,
      'INVALID_REQUEST_STATE'
    );
  }

  request.status = FRIEND_REQUEST_STATUS.ACCEPTED;
  request.respondedAt = new Date();
  await request.save();

  await Promise.all([
    User.updateOne(
      { _id: request.sender },
      { $addToSet: { friends: request.receiver } }
    ),
    User.updateOne(
      { _id: request.receiver },
      { $addToSet: { friends: request.sender } }
    ),
  ]);

  return request.populate([
    { path: 'sender', select: PUBLIC_USER_FIELDS },
    { path: 'receiver', select: PUBLIC_USER_FIELDS },
  ]);
};

/**
 * Rejects a pending incoming friend request.
 */
export const rejectFriendRequest = async ({ requestId, currentUserId }) => {
  const request = await FriendRequest.findById(requestId);
  if (!request) {
    throw ApiError.notFound('Friend request not found', 'REQUEST_NOT_FOUND');
  }

  if (!request.receiver.equals(currentUserId)) {
    throw ApiError.forbidden(
      'Only the recipient can reject this friend request',
      'NOT_REQUEST_RECEIVER'
    );
  }

  if (request.status !== FRIEND_REQUEST_STATUS.PENDING) {
    throw ApiError.badRequest(
      `Cannot reject a friend request that is already ${request.status}`,
      null,
      'INVALID_REQUEST_STATE'
    );
  }

  request.status = FRIEND_REQUEST_STATUS.REJECTED;
  request.respondedAt = new Date();
  await request.save();

  return request.populate([
    { path: 'sender', select: PUBLIC_USER_FIELDS },
    { path: 'receiver', select: PUBLIC_USER_FIELDS },
  ]);
};

/**
 * Cancels a pending outgoing friend request sent by the current user.
 */
export const cancelFriendRequest = async ({ requestId, currentUserId }) => {
  const request = await FriendRequest.findById(requestId);
  if (!request) {
    throw ApiError.notFound('Friend request not found', 'REQUEST_NOT_FOUND');
  }

  if (!request.sender.equals(currentUserId)) {
    throw ApiError.forbidden(
      'Only the sender can cancel this friend request',
      'NOT_REQUEST_SENDER'
    );
  }

  if (request.status !== FRIEND_REQUEST_STATUS.PENDING) {
    throw ApiError.badRequest(
      `Cannot cancel a friend request that is already ${request.status}`,
      null,
      'INVALID_REQUEST_STATE'
    );
  }

  request.status = FRIEND_REQUEST_STATUS.CANCELLED;
  request.respondedAt = new Date();
  await request.save();

  return request;
};

/**
 * Removes a bidirectional friendship between currentUser and friendId.
 */
export const removeFriend = async ({ currentUser, friendId }) => {
  if (currentUser._id.toString() === friendId.toString()) {
    throw ApiError.badRequest('You cannot remove yourself as a friend', null, 'INVALID_OPERATION');
  }

  const isFriend = (currentUser.friends || []).some(
    (id) => id.toString() === friendId.toString()
  );

  if (!isFriend) {
    throw ApiError.notFound('This user is not in your friends list', 'NOT_FRIENDS');
  }

  await Promise.all([
    User.updateOne({ _id: currentUser._id }, { $pull: { friends: friendId } }),
    User.updateOne({ _id: friendId }, { $pull: { friends: currentUser._id } }),
  ]);
};
