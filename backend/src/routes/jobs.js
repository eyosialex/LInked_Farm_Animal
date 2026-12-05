const express = require('express');
const router = express.Router();
const jobController = require('../controllers/jobController');
const { authenticate, authorize } = require('../middleware/auth');

// ─── PUBLIC ──────────────────────────────────────────────────
router.get('/', jobController.getJobs);
router.get('/:id', jobController.getJob);

// ─── AUTHENTICATED ────────────────────────────────────────────
// Only farmers can post and manage farm job opportunities
router.post('/', authenticate, authorize('farmer'), jobController.createJob);

// View & manage own postings (farmers only)
router.get('/my/posted', authenticate, authorize('farmer'), jobController.getMyJobs);
router.patch('/:id', authenticate, authorize('farmer'), jobController.updateJob);
router.delete('/:id', authenticate, authorize('farmer'), jobController.deleteJob);

// Applications
router.post('/:id/apply', authenticate, jobController.applyForJob);
router.get('/:id/applications', authenticate, authorize('farmer'), jobController.getApplications);
router.patch('/applications/:id/status', authenticate, authorize('farmer'), jobController.updateApplicationStatus);

// Applicant views their own applications
router.get('/my/applications', authenticate, jobController.getMyApplications);

module.exports = router;
