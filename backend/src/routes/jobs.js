const express = require('express');
const router = express.Router();
const jobController = require('../controllers/jobController');
const { authenticate } = require('../middleware/auth');

// ─── PUBLIC ──────────────────────────────────────────────────
router.get('/', jobController.getJobs);
router.get('/:id', jobController.getJob);

// ─── AUTHENTICATED ────────────────────────────────────────────
// Anyone logged in can post a job (farmer, advisor, admin)
router.post('/', authenticate, jobController.createJob);

// View & manage own postings
router.get('/my/posted', authenticate, jobController.getMyJobs);
router.patch('/:id', authenticate, jobController.updateJob);
router.delete('/:id', authenticate, jobController.deleteJob);

// Applications
router.post('/:id/apply', authenticate, jobController.applyForJob);
router.get('/:id/applications', authenticate, jobController.getApplications);
router.patch('/applications/:id/status', authenticate, jobController.updateApplicationStatus);

// Applicant views their own applications
router.get('/my/applications', authenticate, jobController.getMyApplications);

module.exports = router;
