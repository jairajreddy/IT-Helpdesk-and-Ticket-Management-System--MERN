const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendEmail } = require('../services/emailService');

const departments = ['Information Technology', 'Human Resources', 'Finance', 'Operations', 'Marketing', 'Administration', 'Other'];

const validatePassword = (password) => typeof password === 'string'
  && password.length >= 8
  && password.length <= 64
  && !/\s/.test(password)
  && /[A-Z]/.test(password)
  && /[a-z]/.test(password)
  && /\d/.test(password)
  && /[^A-Za-z0-9]/.test(password);

const signToken = (payload) => jwt.sign(payload, process.env.JWT_SECRET, {
  expiresIn: process.env.JWT_EXPIRES_IN || '12h'
});

const setAuthCookie = (res, token) => {
  res.cookie('token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 12 * 60 * 60 * 1000
  });
};

const loginAdmin = (password, res) => {
  if (process.env.NODE_ENV === 'production') {
    res.status(403).json({ success: false, message: 'Hardcoded administrator login is disabled in production' });
    return;
  }
  if (password !== 'admin') {
    res.status(401).json({ success: false, message: 'Invalid email or password' });
    return;
  }
  const token = signToken({ id: 'hardcoded-admin', role: 'ADMIN' });
  setAuthCookie(res, token);
  res.json({ success: true, token, user: { id: 'hardcoded-admin', fullName: 'Administrator', email: 'admin@gmail.com', role: 'ADMIN' } });
};

const register = async (req, res, next) => {
  try {
    const { fullName, employeeId, email, mobile, department, password, confirmPassword, termsAccepted, role } = req.body;
    if (role && role !== 'EMPLOYEE') {
      return res.status(403).json({ success: false, message: 'Public registration is available for employees only' });
    }
    if (!fullName || fullName.trim().length < 3 || fullName.trim().length > 50 || !/^[A-Za-z .,'-]+$/u.test(fullName.trim()) || /^\d+$/.test(fullName.trim())) {
      return res.status(400).json({ success: false, message: 'Full name is invalid' });
    }
    if (!employeeId || !/^[A-Za-z0-9-]{3,20}$/.test(employeeId)) {
      return res.status(400).json({ success: false, message: 'Employee ID must be 3-20 letters, numbers or hyphens' });
    }
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail === 'admin@gmail.com') {
      return res.status(400).json({ success: false, message: 'Email address is invalid or reserved' });
    }
    if (!/^\d{10}$/.test(String(mobile || ''))) return res.status(400).json({ success: false, message: 'Mobile number must contain exactly 10 digits' });
    if (!departments.includes(department)) return res.status(400).json({ success: false, message: 'Select a valid department' });
    if (!validatePassword(password)) return res.status(400).json({ success: false, message: 'Password does not meet complexity requirements' });
    if (password !== confirmPassword) return res.status(400).json({ success: false, message: 'Passwords do not match' });
    if (termsAccepted !== true) return res.status(400).json({ success: false, message: 'Terms and conditions must be accepted' });

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      fullName: fullName.trim(),
      employeeId: employeeId.trim().toUpperCase(),
      email: normalizedEmail,
      mobile: String(mobile),
      department,
      passwordHash,
      role: 'EMPLOYEE',
      accountStatus: 'ACTIVE',
      mustChangePassword: false
    });

    await sendEmail({
      to: user.email,
      subject: 'Welcome to IT Helpdesk',
      text: `Hello ${user.fullName},\n\nYour employee account has been created successfully.\n\nRegards,\nIT Helpdesk Team`
    });

    res.status(201).json({ success: true, message: 'Registration successful' });
  } catch (error) { next(error); }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!normalizedEmail || !password) return res.status(400).json({ success: false, message: 'Email and password are required' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) return res.status(400).json({ success: false, message: 'Invalid email format' });
    if (normalizedEmail === 'admin@gmail.com') return loginAdmin(password, res);

    const user = await User.findOne({ email: normalizedEmail });
    if (!user || user.accountStatus !== 'ACTIVE') {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ success: false, message: 'Invalid email or password' });

    const token = signToken({ id: user._id, role: user.role });
    setAuthCookie(res, token);
    res.json({
      success: true,
      token,
      user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role, mustChangePassword: user.mustChangePassword }
    });
  } catch (error) { next(error); }
};

const adminLogin = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (String(email || '').trim().toLowerCase() !== 'admin@gmail.com') {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    loginAdmin(password, res);
  } catch (error) { next(error); }
};

const me = (req, res) => {
  res.json({ success: true, user: req.user });
};

const logout = (req, res) => {
  res.clearCookie('token');
  res.json({ success: true, message: 'Logged out successfully' });
};

const changePassword = async (req, res, next) => {
  try {
    if (req.user.role === 'ADMIN') return res.status(400).json({ success: false, message: 'The predefined administrator password cannot be changed through this endpoint' });
    const { currentPassword, newPassword, confirmPassword } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (!(await bcrypt.compare(currentPassword || '', user.passwordHash))) return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    if (!validatePassword(newPassword)) return res.status(400).json({ success: false, message: 'New password does not meet complexity requirements' });
    if (newPassword !== confirmPassword) return res.status(400).json({ success: false, message: 'Passwords do not match' });
    user.passwordHash = await bcrypt.hash(newPassword, 12);
    user.mustChangePassword = false;
    await user.save();
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) { next(error); }
};

module.exports = { register, login, adminLogin, me, logout, changePassword, validatePassword };
