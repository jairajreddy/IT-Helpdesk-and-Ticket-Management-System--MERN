const express = require('express');
const auth = require('../middleware/authMiddleware');
const role = require('../middleware/roleMiddleware');
const { getProfile, updateProfile, getDashboard } = require('../controllers/userController');

const router = express.Router();
router.use(auth, role('EMPLOYEE'));
router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.get('/dashboard', getDashboard);

module.exports = router;
