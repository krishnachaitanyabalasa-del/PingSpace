import { z } from 'zod';

const objectIdSchema = z
  .string({ required_error: 'ID is required' })
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid resource ID format');

export const mediaIdParamSchema = z.object({
  mediaId: objectIdSchema,
});

export const uploadMediaBodySchema = z.object({
  content: z
    .string()
    .trim()
    .max(4000, 'Caption cannot exceed 4000 characters')
    .optional()
    .default(''),
  replyTo: objectIdSchema.optional(),
  clientMessageId: z.string().trim().min(1).max(100).optional(),
});
