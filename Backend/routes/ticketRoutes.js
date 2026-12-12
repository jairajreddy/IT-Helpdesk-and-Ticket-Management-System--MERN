const express = require('express');
const auth = require('../middleware/authMiddleware');
const role = require('../middleware/roleMiddleware');
const upload = require('../middleware/uploadMiddleware');
const {
  createTicket,
  getMyTickets,
  getTicketById,
  getHistory,
  getComments,
  addComment,
  reopenTicket,
  closeTicket,
  submitFeedback,
  downloadAttachment
} = require('../controllers/ticketController');

const router = express.Router();
router.use(auth);

router.post('/', role('EMPLOYEE'), upload.array('attachments', 3), createTicket);
router.get('/my-tickets', role('EMPLOYEE'), getMyTickets);
router.get('/:id', getTicketById);
router.get('/:id/history', getHistory);
router.get('/:id/comments', getComments);
router.post('/:id/comments', role('EMPLOYEE', 'TECHNICIAN', 'ADMIN'), addComment);
router.patch('/:id/reopen', role('EMPLOYEE'), reopenTicket);
router.patch('/:id/close', role('EMPLOYEE'), closeTicket);
router.post('/:id/feedback', role('EMPLOYEE'), submitFeedback);
router.get('/:id/attachments/:attachmentId', downloadAttachment);

module.exports = router;
