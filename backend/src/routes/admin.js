const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');

// All admin routes require authentication + admin role
const adminOnly = [authenticate, authorize('admin')];

router.get('/stats', ...adminOnly, adminController.getStats);
router.get('/audit-logs', ...adminOnly, adminController.getAuditLogs);

// User management
router.get('/users', ...adminOnly, adminController.getUsers);
router.patch('/users/:id/status', ...adminOnly, adminController.setUserStatus);

// Advisor verification
router.patch('/advisors/:id/verify', ...adminOnly, adminController.verifyAdvisor);

// Seller verification
router.patch('/sellers/:id/verify', ...adminOnly, adminController.verifySeller);

// Review moderation
router.patch('/reviews/:id/moderate', ...adminOnly, adminController.moderateReview);

// Knowledge base management
router.get('/knowledge', ...adminOnly, adminController.getKnowledgeDocs);
router.post('/knowledge', ...adminOnly, adminController.createKnowledgeDoc);
router.patch('/knowledge/:id', ...adminOnly, adminController.updateKnowledgeDoc);
router.delete('/knowledge/:id', ...adminOnly, adminController.deleteKnowledgeDoc);

module.exports = router;
