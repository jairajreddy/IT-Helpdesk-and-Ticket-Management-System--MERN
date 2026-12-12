const express = require('express');
const auth = require('../middleware/authMiddleware');
const role = require('../middleware/roleMiddleware');
const upload = require('../middleware/uploadMiddleware');
const {
  getDashboard,
  getTickets,
  updateStatus,
  addNote,
  resolveTicket,
  getResolutionHistory,
  getProfile,
  updateProfile
} = require('../controllers/technicianController');

const router = express.Router();
router.use(auth, role('TECHNICIAN'));
router.get('/dashboard', getDashboard);
router.get('/tickets', getTickets);
router.patch('/tickets/:id/status', updateStatus);
router.post('/tickets/:id/notes', addNote);
router.post('/tickets/:id/resolve', upload.array('attachments', 3), resolveTicket);
router.get('/resolution-history', getResolutionHistory);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);

module.exports = router;
