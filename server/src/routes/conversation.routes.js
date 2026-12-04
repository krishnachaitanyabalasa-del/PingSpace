import { Router } from 'express';
import {
  listConversations,
  listMessages,
  markReadHandler,
  openDirectConversation,
  sendMessageHandler,
} from '../controllers/conversation.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import {
  conversationIdParamSchema,
  directConversationSchema,
  messagesQuerySchema,
  sendMessageSchema,
} from '../validators/conversation.validator.js';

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
router.patch(
  '/:conversationId/read',
  validate(conversationIdParamSchema, 'params'),
  markReadHandler
);

export default router;
