import User from '../models/User.model.js';
import ApiError from '../utils/ApiError.js';
import { signAuthToken } from '../utils/jwt.js';

/**
 * Registers a new user account, hashes the password via Mongoose hook, and issues a JWT.
 */
export const registerUser = async ({ name, username, email, password }) => {
  const existingEmail = await User.findOne({ email }).lean();
  if (existingEmail) {
    throw ApiError.conflict('An account with this email already exists', { field: 'email' }, 'EMAIL_TAKEN');
  }

  if (username) {
    const existingUsername = await User.findOne({ username }).lean();
    if (existingUsername) {
      throw ApiError.conflict('This username is already taken', { field: 'username' }, 'USERNAME_TAKEN');
    }
  }

  const user = await User.create({
    name,
    ...(username ? { username } : {}),
    email,
    password,
    isOnline: true,
    lastSeenAt: new Date(),
  });

  const token = signAuthToken(user._id);
  return { user, token };
};

/**
 * Verifies email/password credentials and issues a persistent session JWT.
 */
export const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  user.isOnline = true;
  user.lastSeenAt = new Date();
  await user.save();

  const token = signAuthToken(user._id);
  return { user, token };
};

/**
 * Marks a user offline upon explicit logout.
 */
export const logoutUser = async (user) => {
  if (!user) return;
  user.isOnline = false;
  user.lastSeenAt = new Date();
  await user.save();
};
