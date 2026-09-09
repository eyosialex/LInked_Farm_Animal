const express = require('express');
const router = express.Router();
const learningController = require('../controllers/learningController');
const { authenticate, authorize } = require('../middleware/auth');

// ─── PUBLIC ──────────────────────────────────────────────────
router.get('/', learningController.getMaterials);
router.get('/:id', learningController.getMaterial);

// ─── AUTHENTICATED ────────────────────────────────────────────
// Progress tracking — any authenticated user
router.post('/:id/progress', authenticate, learningController.updateProgress);
router.get('/progress/my', authenticate, learningController.getMyProgress);

// Create / edit content — advisors and admins
router.post('/', authenticate, authorize('advisor', 'admin'), learningController.createMaterial);
router.patch('/:id', authenticate, authorize('advisor', 'admin'), learningController.updateMaterial);

// Delete — admin only
router.delete('/:id', authenticate, authorize('admin'), learningController.deleteMaterial);

module.exports = router;
