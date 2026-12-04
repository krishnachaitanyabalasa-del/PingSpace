import { FriendRequest, FRIEND_REQUEST_STATUS, User } from '../models/index.js';
import ApiError from '../utils/ApiError.js';

const ALLOWED_PROFILE_FIELDS = ['name', 'username', 'profilePicture', 'bio'];
const PUBLIC_USER_PROJECTION = 'name username email profilePicture bio isOnline lastSeenAt';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Updates allowed profile attributes (name, username, profilePicture, bio) for an authenticated user.
 */
export const updateUserProfile = async (userId, updates) => {
  if (updates.username) {
    const existing = await User.findOne({
      username: updates.username,
      _id: { $ne: userId },
    }).lean();

    if (existing) {
      throw ApiError.conflict(
        'This username is already taken',
        { field: 'username' },
        'USERNAME_TAKEN'
      );
    }
  }

  const sanitizedUpdates = {};
  for (const field of ALLOWED_PROFILE_FIELDS) {
    if (updates[field] !== undefined) {
      sanitizedUpdates[field] = updates[field];
    }
  }

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $set: sanitizedUpdates },
    { new: true, runValidators: true }
  );

  if (!updatedUser) {
    throw ApiError.notFound('User account not found', 'USER_NOT_FOUND');
  }

  return updatedUser;
};

/**
 * Searches users by name or email (case-insensitive) and annotates relationship status.
 */
export const searchUsers = async ({ currentUser, query, limit = 20 }) => {
  const regex = new RegExp(escapeRegex(query), 'i');

  const users = await User.find({
    _id: { $ne: currentUser._id },
    $or: [{ name: regex }, { email: regex }],
  })
    .select(PUBLIC_USER_PROJECTION)
    .sort({ name: 1 })
    .limit(limit)
    .lean();

  if (users.length === 0) {
    return [];
  }

  const candidateIds = users.map((u) => u._id);
  const friendIdSet = new Set((currentUser.friends || []).map((id) => id.toString()));

  const pendingRequests = await FriendRequest.find({
    status: FRIEND_REQUEST_STATUS.PENDING,
    $or: [
      { sender: currentUser._id, receiver: { $in: candidateIds } },
      { sender: { $in: candidateIds }, receiver: currentUser._id },
    ],
  }).lean();

  const outgoingByUserId = new Map();
  const incomingByUserId = new Map();

  for (const req of pendingRequests) {
    const senderId = req.sender.toString();
    const receiverId = req.receiver.toString();
    const requestId = req._id.toString();

    if (senderId === currentUser._id.toString()) {
      outgoingByUserId.set(receiverId, requestId);
    } else {
      incomingByUserId.set(senderId, requestId);
    }
  }

  return users.map((user) => {
    const id = user._id.toString();
    let relationship = { status: 'none', requestId: null };

    if (friendIdSet.has(id)) {
      relationship = { status: 'friends', requestId: null };
    } else if (outgoingByUserId.has(id)) {
      relationship = { status: 'outgoing_pending', requestId: outgoingByUserId.get(id) };
    } else if (incomingByUserId.has(id)) {
      relationship = { status: 'incoming_pending', requestId: incomingByUserId.get(id) };
    }

    return {
      ...user,
      relationship,
    };
  });
};
