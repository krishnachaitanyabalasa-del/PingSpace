import { z } from 'zod';

const HTTP_OR_DATA_IMAGE_REGEX =
  /^(https?:\/\/.+|data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+)$/i;

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(60, 'Name cannot exceed 60 characters')
      .optional(),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .min(3, 'Username must be at least 3 characters')
      .max(30, 'Username cannot exceed 30 characters')
      .regex(
        /^[a-z0-9_]+$/,
        'Username may only contain lowercase letters, numbers, and underscores'
      )
      .optional(),
    profilePicture: z
      .string()
      .trim()
      .max(2_000_000, 'Profile picture payload is too large')
      .refine(
        (val) => val === '' || HTTP_OR_DATA_IMAGE_REGEX.test(val),
        'Profile picture must be a valid HTTP(S) URL or base64 image'
      )
      .optional(),
    bio: z
      .string()
      .trim()
      .max(200, 'Bio cannot exceed 200 characters')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one profile field must be provided',
  });

export const searchUsersQuerySchema = z.object({
  q: z
    .string({ required_error: 'Search query is required' })
    .trim()
    .min(1, 'Search query cannot be empty')
    .max(80, 'Search query cannot exceed 80 characters'),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
