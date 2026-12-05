const express = require('express');
const router = express.Router();
const advisorController = require('../controllers/advisorController');
const { authenticate, authorize } = require('../middleware/auth');

// ─── PUBLIC ──────────────────────────────────────────────────
router.get('/', advisorController.getAdvisors);

// ─── ADVISOR PROFILE (own) ───────────────────────────────────
router.get('/profile/me', authenticate, authorize('advisor'), advisorController.getMyProfile);
router.patch('/profile/me', authenticate, authorize('advisor'), advisorController.updateMyProfile);

// ─── BOOKINGS ────────────────────────────────────────────────
// Farmer creates a booking; both farmer & advisor can list their bookings
router.post('/bookings', authenticate, authorize('farmer'), advisorController.createBooking);
router.get('/bookings', authenticate, authorize('farmer', 'advisor'), advisorController.getBookings);

// Advisor updates booking status
router.patch('/bookings/:id/status', authenticate, authorize('advisor'), advisorController.updateBookingStatus);

// Advisor submits visit report
router.post('/bookings/:id/report', authenticate, authorize('advisor'), advisorController.submitVisitReport);

// Farmer submits review after completed booking
router.post('/bookings/:id/review', authenticate, authorize('farmer'), advisorController.submitReview);

// Animal status check-in messages & farmer-granted animal status access
router.get('/bookings/:id/messages', authenticate, authorize('farmer', 'advisor'), advisorController.getBookingMessages);
router.get('/bookings/:id/animal-status', authenticate, authorize('farmer', 'advisor'), advisorController.getBookingAnimalDetails);
router.post('/bookings/:id/ask-status', authenticate, authorize('advisor'), advisorController.askAnimalStatus);
router.post('/bookings/:id/reply-status', authenticate, authorize('farmer'), advisorController.replyAnimalStatus);

// ─── PUBLIC DETAIL (keep after static routes like /bookings) ─
router.get('/:id', advisorController.getAdvisor);

module.exports = router;
