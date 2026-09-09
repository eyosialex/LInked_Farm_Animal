const express = require('express');
const router = express.Router();
const farmerController = require('../controllers/farmerController');
const { authenticate, authorize } = require('../middleware/auth');

// All routes require authentication and farmer role
router.get('/profile', authenticate, authorize('farmer'), farmerController.getMyProfile);
router.patch('/profile', authenticate, authorize('farmer'), farmerController.updateMyProfile);

module.exports = router;
