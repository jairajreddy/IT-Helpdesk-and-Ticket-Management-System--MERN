const express = require('express');
const { rateLimit } = require('express-rate-limit');
const auth = require('../middleware/authMiddleware');
const { register, login, adminLogin, me, logout, changePassword } = require('../controllers/authController');

const router = express.Router();
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many login attempts. Try again later.' } });

router.post('/register', register);
router.post('/login', loginLimiter, login);
router.post('/admin/login', loginLimiter, adminLogin);
router.post('/logout', auth, logout);
router.get('/me', auth, me);
router.put('/change-password', auth, changePassword);

module.exports = router;
