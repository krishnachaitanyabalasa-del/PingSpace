import { Router } from 'express';
import {
  listConversations,
  listMessages,
  markReadHandler,
  openDirectConversation,
  sendMessageHandler,
} from '../controllers/conversation.controller.js';
import { uploadConversationMediaHandler } from '../controllers/media.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { uploadMediaSingle } from '../middleware/upload.middleware.js';
import validate from '../middleware/validate.middleware.js';
import {
  conversationIdParamSchema,
  directConversationSchema,
  messagesQuerySchema,
  sendMessageSchema,
} from '../validators/conversation.validator.js';
import { uploadMediaBodySchema } from '../validators/media.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', listConversations);
router.post('/direct', validate(directConversationSchema), openDirectConversation);
router.get(
  '/:conversationId/messages',
  validate(conversationIdParamSchema, 'params'),
  validate(messagesQuerySchema, 'query'),
  listMessages
);
router.post(
  '/:conversationId/messages',
  validate(conversationIdParamSchema, 'params'),
  validate(sendMessageSchema),
  sendMessageHandler
);
router.post(
  '/:conversationId/media',
  validate(conversationIdParamSchema, 'params'),
  uploadMediaSingle,
  validate(uploadMediaBodySchema),
  uploadConversationMediaHandler
);
router.patch(
  '/:conversationId/read',
  validate(conversationIdParamSchema, 'params'),
  markReadHandler
);

export default router;
