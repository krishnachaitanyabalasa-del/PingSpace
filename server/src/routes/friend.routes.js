import { Router } from 'express';
import {
  acceptRequest,
  cancelRequest,
  createFriendRequest,
  listFriends,
  listIncomingRequests,
  listOutgoingRequests,
  rejectRequest,
  unfriendUser,
} from '../controllers/friend.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import {
  friendIdParamSchema,
  requestIdParamSchema,
  sendFriendRequestSchema,
} from '../validators/friend.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', listFriends);
router.get('/requests/incoming', listIncomingRequests);
router.get('/requests/outgoing', listOutgoingRequests);
router.post('/requests', validate(sendFriendRequestSchema), createFriendRequest);
router.patch(
  '/requests/:requestId/accept',
  validate(requestIdParamSchema, 'params'),
  acceptRequest
);
router.patch(
  '/requests/:requestId/reject',
  validate(requestIdParamSchema, 'params'),
  rejectRequest
);
router.delete(
  '/requests/:requestId',
  validate(requestIdParamSchema, 'params'),
  cancelRequest
);
router.delete('/:friendId', validate(friendIdParamSchema, 'params'), unfriendUser);

export default router;
