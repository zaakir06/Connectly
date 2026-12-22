
import { Router } from 'express';

import {
  register,
  login,
  me,
  logout
} from '../controllers/authController.js';

import {
  searchUsers,
  updateProfile
} from '../controllers/userController.js';

import {
  listConversations,
  createDirectConversation,
  createGroup,
  updateConversationSettings,
  addGroupMembers
} from '../controllers/conversationController.js';

import {
  listMessages,
  sendMessage,
  markRead,
  deleteMessage
} from '../controllers/messageController.js';

import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'chat-api'
  });
});

// Authentication
router.post('/auth/register', register);
router.post('/auth/login', login);

router.use(protect);

router.get('/auth/me', protect,me);
router.post('/auth/logout', logout);

// Users
router.get('/users', searchUsers);
router.patch('/users/me', updateProfile);

// Conversations
router.get('/conversations', listConversations);
router.post('/conversations/direct', createDirectConversation);
router.post('/conversations/groups', createGroup);
router.patch('/conversations/:id/settings', updateConversationSettings);
router.post('/conversations/:id/members', addGroupMembers);

// Messages
router.get('/conversations/:conversationId/messages', listMessages);
router.post('/conversations/:conversationId/messages', sendMessage);
router.post('/conversations/:conversationId/read', markRead);
router.delete('/messages/:messageId', deleteMessage);
export default router;
