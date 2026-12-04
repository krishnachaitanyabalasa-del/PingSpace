import { z } from 'zod';

const objectIdSchema = z
  .string({ required_error: 'ID is required' })
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid resource ID format');

const cursorSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      const [isoPart, idPart] = val.split('_');
      const dateOk = !Number.isNaN(Date.parse(isoPart));
      const idOk = !idPart || /^[0-9a-fA-F]{24}$/.test(idPart);
      return dateOk && idOk;
    },
    { message: 'Invalid pagination cursor format' }
  );

export const directConversationSchema = z.object({
  recipientId: objectIdSchema,
});

export const conversationIdParamSchema = z.object({
  conversationId: objectIdSchema,
});

export const messagesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(30),
  before: cursorSchema.optional(),
  after: cursorSchema.optional(),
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
