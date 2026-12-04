import { Router } from 'express';
import {
  getMyProfile,
  searchUsersHandler,
  updateMyProfile,
} from '../controllers/user.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import {
  searchUsersQuerySchema,
  updateProfileSchema,
} from '../validators/user.validator.js';

const router = Router();

// All user routes require a valid authenticated session
router.use(requireAuth);

router.get('/profile', getMyProfile);
router.patch('/profile', validate(updateProfileSchema), updateMyProfile);
router.get('/search', validate(searchUsersQuerySchema, 'query'), searchUsersHandler);

export default router;
