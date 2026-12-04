import { z } from 'zod';

const objectIdSchema = z
  .string({ required_error: 'ID is required' })
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid resource ID format');

export const directConversationSchema = z.object({
  recipientId: objectIdSchema,
});

export const conversationIdParamSchema = z.object({
  conversationId: objectIdSchema,
});

export const messagesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  before: z.string().datetime().optional(),
});

export const sendMessageSchema = z.object({
  content: z
    .string({ required_error: 'Message content is required' })
    .trim()
    .min(1, 'Message cannot be empty')
    .max(4000, 'Message cannot exceed 4000 characters'),
  replyTo: objectIdSchema.optional(),
  clientMessageId: z.string().trim().min(1).max(100).optional(),
});
