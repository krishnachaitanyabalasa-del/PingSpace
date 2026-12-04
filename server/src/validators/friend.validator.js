import { z } from 'zod';

const objectIdSchema = z
  .string({ required_error: 'ID is required' })
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid resource ID format');

export const sendFriendRequestSchema = z.object({
  receiverId: objectIdSchema,
});

export const requestIdParamSchema = z.object({
  requestId: objectIdSchema,
});

export const friendIdParamSchema = z.object({
  friendId: objectIdSchema,
});
