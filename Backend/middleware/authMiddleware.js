const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authMiddleware = async (req, res, next) => {
  try {
    const bearer = req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.split(' ')[1]
      : null;
    const token = bearer || req.cookies?.token;

    if (!token) return res.status(401).json({ success: false, message: 'Authentication required' });

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.role === 'ADMIN') {
      req.user = { id: 'hardcoded-admin', role: 'ADMIN', fullName: 'Administrator', email: 'admin@gmail.com' };
      return next();
    }

    const user = await User.findById(payload.id).select('-passwordHash');
    if (!user || user.accountStatus !== 'ACTIVE') {
      return res.status(401).json({ success: false, message: 'Account is unavailable' });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });
    }
    next(error);
  }
};

module.exports = authMiddleware;
