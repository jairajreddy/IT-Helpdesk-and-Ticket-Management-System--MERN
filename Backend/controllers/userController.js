const User = require('../models/User');
const Ticket = require('../models/Ticket');

const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-passwordHash');
    res.json({ success: true, user });
  } catch (error) { next(error); }
};

const updateProfile = async (req, res, next) => {
  try {
    const { fullName, mobile, department } = req.body;
    if (req.user.role !== 'EMPLOYEE') return res.status(403).json({ success: false, message: 'Only employees can use this profile endpoint' });
    if (fullName && (fullName.trim().length < 3 || fullName.trim().length > 50)) return res.status(400).json({ success: false, message: 'Full name must contain 3-50 characters' });
    if (mobile && !/^\d{10}$/.test(String(mobile))) return res.status(400).json({ success: false, message: 'Mobile number must contain exactly 10 digits' });

    const updates = {};
    if (fullName) updates.fullName = fullName.trim();
    if (mobile) updates.mobile = String(mobile);
    if (department) updates.department = department;
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true }).select('-passwordHash');
    res.json({ success: true, user });
  } catch (error) { next(error); }
};

const getDashboard = async (req, res, next) => {
  try {
    const base = { employeeId: req.user._id };
    const [total, open, assigned, inProgress, resolved, closed, reopened] = await Promise.all([
      Ticket.countDocuments(base),
      Ticket.countDocuments({ ...base, status: 'OPEN' }),
      Ticket.countDocuments({ ...base, status: 'ASSIGNED' }),
      Ticket.countDocuments({ ...base, status: 'IN_PROGRESS' }),
      Ticket.countDocuments({ ...base, status: 'RESOLVED' }),
      Ticket.countDocuments({ ...base, status: 'CLOSED' }),
      Ticket.countDocuments({ ...base, status: 'REOPENED' })
    ]);
    res.json({ success: true, statistics: { total, open, assigned, inProgress, resolved, closed, reopened } });
  } catch (error) { next(error); }
};

module.exports = { getProfile, updateProfile, getDashboard };
