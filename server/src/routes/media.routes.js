import { Router } from 'express';
import { accessPrivateMediaHandler } from '../controllers/media.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import { mediaIdParamSchema } from '../validators/media.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/:mediaId', validate(mediaIdParamSchema, 'params'), accessPrivateMediaHandler);

export default router;
