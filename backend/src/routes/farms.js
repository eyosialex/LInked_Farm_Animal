const express = require('express');
const router = express.Router();
const farmController = require('../controllers/farmController');
const { authenticate, authorize } = require('../middleware/auth');

// All require farmer role
router.get('/', authenticate, authorize('farmer'), farmController.getMyFarms);
router.post('/', authenticate, authorize('farmer'), farmController.createFarm);
router.get('/:id', authenticate, authorize('farmer'), farmController.getFarm);
router.patch('/:id', authenticate, authorize('farmer'), farmController.updateFarm);
router.delete('/:id', authenticate, authorize('farmer'), farmController.deleteFarm);

module.exports = router;
