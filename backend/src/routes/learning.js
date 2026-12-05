const express = require('express');
const router = express.Router();
const learningController = require('../controllers/learningController');
const { authenticate, authorize } = require('../middleware/auth');

// ─── PUBLIC LIST ─────────────────────────────────────────────
router.get('/', learningController.getMaterials);

// ─── AUTHENTICATED STATIC ROUTES (keep before /:id) ──────────
router.get('/progress/my', authenticate, learningController.getMyProgress);
router.get('/for-my-animals', authenticate, authorize('farmer'), learningController.getForMyAnimals);
router.get('/my/posted', authenticate, authorize('advisor', 'admin'), learningController.getMyMaterials);

// ─── PUBLIC DETAIL ───────────────────────────────────────────
router.get('/:id', learningController.getMaterial);

// ─── PROGRESS & AUTHORING ────────────────────────────────────
router.post('/:id/progress', authenticate, learningController.updateProgress);
router.post('/', authenticate, authorize('advisor', 'admin'), learningController.createMaterial);
router.patch('/:id', authenticate, authorize('advisor', 'admin'), learningController.updateMaterial);
router.delete('/:id', authenticate, authorize('advisor', 'admin'), learningController.deleteMaterial);

module.exports = router;
