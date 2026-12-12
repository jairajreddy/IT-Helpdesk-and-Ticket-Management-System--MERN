const express = require('express');
const auth = require('../middleware/authMiddleware');
const role = require('../middleware/roleMiddleware');
const {
  getDashboard,
  getEmployees,
  updateEmployeeStatus,
  createTechnician,
  getTechnicians,
  updateTechnician,
  updateTechnicianStatus,
  getTickets,
  assignTicket,
  reassignTicket,
  changePriority,
  getReports
} = require('../controllers/adminController');

const router = express.Router();
router.use(auth, role('ADMIN'));
router.get('/dashboard', getDashboard);
router.get('/employees', getEmployees);
router.patch('/employees/:id/status', updateEmployeeStatus);
router.post('/technicians', createTechnician);
router.get('/technicians', getTechnicians);
router.put('/technicians/:id', updateTechnician);
router.patch('/technicians/:id/status', updateTechnicianStatus);
router.get('/tickets', getTickets);
router.patch('/tickets/:id/assign', assignTicket);
router.patch('/tickets/:id/reassign', reassignTicket);
router.patch('/tickets/:id/priority', changePriority);
router.get('/reports', getReports);

module.exports = router;
