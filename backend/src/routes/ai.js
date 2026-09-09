const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { authenticate } = require('../middleware/auth');

// POST /api/ai/ask — authenticated so we can save conversation history
router.post('/ask', authenticate, aiController.askAI);

// GET /api/ai/conversations — list farmer's past conversations
router.get('/conversations', authenticate, aiController.getConversations);

// GET /api/ai/conversations/:id — get messages in a conversation
router.get('/conversations/:id', authenticate, aiController.getConversationMessages);

module.exports = router;
