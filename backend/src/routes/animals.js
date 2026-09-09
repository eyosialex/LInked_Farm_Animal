const express = require('express');
const router = express.Router();
const animalController = require('../controllers/animalController');
const { authenticate, authorize } = require('../middleware/auth');

const farmerOnly = [authenticate, authorize('farmer')];

// Animals CRUD
router.get('/', ...farmerOnly, animalController.getAnimals);
router.post('/', ...farmerOnly, animalController.createAnimal);
router.get('/:id', ...farmerOnly, animalController.getAnimal);
router.patch('/:id', ...farmerOnly, animalController.updateAnimal);
router.delete('/:id', ...farmerOnly, animalController.deleteAnimal);

// Health records
router.get('/:id/health', ...farmerOnly, animalController.getHealthRecords);
router.post('/:id/health', ...farmerOnly, animalController.createHealthRecord);

// Feed records
router.get('/:id/feed', ...farmerOnly, animalController.getFeedRecords);
router.post('/:id/feed', ...farmerOnly, animalController.createFeedRecord);

// Breeding records
router.get('/:id/breeding', ...farmerOnly, animalController.getBreedingRecords);
router.post('/:id/breeding', ...farmerOnly, animalController.createBreedingRecord);

module.exports = router;
