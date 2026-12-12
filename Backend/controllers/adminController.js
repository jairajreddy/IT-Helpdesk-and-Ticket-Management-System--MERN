const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Ticket = require('../models/Ticket');
const TicketHistory = require('../models/TicketHistory');
const { addHistory } = require('../services/ticketService');
const { sendEmail } = require('../services/emailService');
const { validatePassword } = require('./authController');

const getDashboard = async (req, res, next) => {
  try {
    const [employees, technicians, activeTechnicians, totalTickets, unassigned, assigned, inProgress, waiting, resolved, closed, reopened, critical] = await Promise.all([
      User.countDocuments({ role: 'EMPLOYEE' }),
      User.countDocuments({ role: 'TECHNICIAN' }),
      User.countDocuments({ role: 'TECHNICIAN', accountStatus: 'ACTIVE' }),
      Ticket.countDocuments(),
      Ticket.countDocuments({ status: 'OPEN', assignedTechnicianId: null }),
      Ticket.countDocuments({ status: 'ASSIGNED' }),
      Ticket.countDocuments({ status: 'IN_PROGRESS' }),
      Ticket.countDocuments({ status: 'WAITING_FOR_USER' }),
      Ticket.countDocuments({ status: 'RESOLVED' }),
      Ticket.countDocuments({ status: 'CLOSED' }),
      Ticket.countDocuments({ status: 'REOPENED' }),
      Ticket.countDocuments({ priority: 'CRITICAL' })
    ]);
    const resolvedTickets = await Ticket.find({ resolvedAt: { $ne: null } }).select('createdAt resolvedAt');
    const durations = resolvedTickets.map((ticket) => ticket.resolvedAt - ticket.createdAt).filter((value) => value >= 0);
    const averageResolutionTime = durations.length
      ? Math.round(durations.reduce((sum, value) => sum + value, 0) / durations.length / 3600000)
      : 0;
    res.json({ success: true, statistics: { employees, technicians, activeTechnicians, totalTickets, unassigned, assigned, inProgress, waiting, resolved, closed, reopened, critical, averageResolutionTimeHours: averageResolutionTime } });
  } catch (error) { next(error); }
};

const getEmployees = async (req, res, next) => {
  try {
    const { search, department, page = 1, limit = 10 } = req.query;
    const filter = { role: 'EMPLOYEE' };
    if (search) filter.$or = [
      { fullName: new RegExp(search, 'i') },
      { email: new RegExp(search, 'i') },
      { employeeId: new RegExp(search, 'i') }
    ];
    if (department) filter.department = department;
    const skip = (Number(page) - 1) * Number(limit);
    const [employees, total] = await Promise.all([
      User.find(filter).select('-passwordHash').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      User.countDocuments(filter)
    ]);
    res.json({ success: true, employees, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (error) { next(error); }
};

const updateEmployeeStatus = async (req, res, next) => {
  try {
    const { accountStatus } = req.body;
    if (!['ACTIVE', 'BLOCKED', 'INACTIVE'].includes(accountStatus)) return res.status(400).json({ success: false, message: 'Invalid account status' });
    const employee = await User.findOneAndUpdate({ _id: req.params.id, role: 'EMPLOYEE' }, { accountStatus }, { new: true, runValidators: true }).select('-passwordHash');
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });
    res.json({ success: true, employee });
  } catch (error) { next(error); }
};

const createTechnician = async (req, res, next) => {
  try {
    const { fullName, technicianId, email, mobile, specialization, password, confirmPassword } = req.body;
    if (!fullName || fullName.trim().length < 3 || fullName.trim().length > 50) return res.status(400).json({ success: false, message: 'Full name must contain 3-50 characters' });
    if (!technicianId || !/^[A-Za-z0-9-]{3,20}$/.test(technicianId)) return res.status(400).json({ success: false, message: 'Technician ID must be 3-20 letters, numbers or hyphens' });
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail === 'admin@gmail.com') return res.status(400).json({ success: false, message: 'Email address is invalid or reserved' });
    if (!/^\d{10}$/.test(String(mobile || ''))) return res.status(400).json({ success: false, message: 'Mobile number must contain exactly 10 digits' });
    if (!['Hardware Support', 'Software Support', 'Network Support', 'Security Support', 'General IT Support'].includes(specialization)) return res.status(400).json({ success: false, message: 'Select a valid specialization' });
    if (!validatePassword(password)) return res.status(400).json({ success: false, message: 'Temporary password does not meet complexity requirements' });
    if (password !== confirmPassword) return res.status(400).json({ success: false, message: 'Passwords do not match' });

    const technician = await User.create({
      fullName: fullName.trim(),
      technicianId: technicianId.trim().toUpperCase(),
      email: normalizedEmail,
      mobile: String(mobile),
      specialization,
      passwordHash: await bcrypt.hash(password, 12),
      role: 'TECHNICIAN',
      accountStatus: 'ACTIVE',
      mustChangePassword: true
    });
    await sendEmail({
      to: technician.email,
      subject: 'IT Technician Account Created',
      text: `Hello ${technician.fullName},\n\nA technician account has been created for you.\nYou must change your temporary password after first login.\n\nRegards,\nIT Helpdesk Team`
    });
    res.status(201).json({ success: true, technician: await User.findById(technician._id).select('-passwordHash') });
  } catch (error) { next(error); }
};

const getTechnicians = async (req, res, next) => {
  try {
    const { search, status, page = 1, limit = 10 } = req.query;
    const filter = { role: 'TECHNICIAN' };
    if (search) filter.$or = [{ fullName: new RegExp(search, 'i') }, { email: new RegExp(search, 'i') }, { technicianId: new RegExp(search, 'i') }];
    if (status) filter.accountStatus = status;
    const skip = (Number(page) - 1) * Number(limit);
    const [technicians, total] = await Promise.all([
      User.find(filter).select('-passwordHash').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      User.countDocuments(filter)
    ]);
    const withCounts = await Promise.all(technicians.map(async (technician) => {
      const assignedTicketCount = await Ticket.countDocuments({ assignedTechnicianId: technician._id, status: { $in: ['ASSIGNED', 'IN_PROGRESS', 'WAITING_FOR_USER', 'REOPENED'] } });
      return { ...technician.toObject(), assignedTicketCount };
    }));
    res.json({ success: true, technicians: withCounts, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (error) { next(error); }
};

const updateTechnician = async (req, res, next) => {
  try {
    const allowed = {};
    if (req.body.fullName) allowed.fullName = req.body.fullName.trim();
    if (req.body.mobile) {
      if (!/^\d{10}$/.test(String(req.body.mobile))) return res.status(400).json({ success: false, message: 'Mobile number must contain exactly 10 digits' });
      allowed.mobile = String(req.body.mobile);
    }
    if (req.body.specialization) allowed.specialization = req.body.specialization;
    const technician = await User.findOneAndUpdate({ _id: req.params.id, role: 'TECHNICIAN' }, allowed, { new: true, runValidators: true }).select('-passwordHash');
    if (!technician) return res.status(404).json({ success: false, message: 'Technician not found' });
    res.json({ success: true, technician });
  } catch (error) { next(error); }
};

const updateTechnicianStatus = async (req, res, next) => {
  try {
    const { accountStatus } = req.body;
    if (!['ACTIVE', 'INACTIVE', 'BLOCKED'].includes(accountStatus)) return res.status(400).json({ success: false, message: 'Invalid account status' });
    if (accountStatus !== 'ACTIVE') {
      const activeCount = await Ticket.countDocuments({ assignedTechnicianId: req.params.id, status: { $in: ['ASSIGNED', 'IN_PROGRESS', 'WAITING_FOR_USER', 'REOPENED'] } });
      if (activeCount > 0) return res.status(409).json({ success: false, message: 'Reassign active tickets before deactivating this technician' });
    }
    const technician = await User.findOneAndUpdate({ _id: req.params.id, role: 'TECHNICIAN' }, { accountStatus }, { new: true, runValidators: true }).select('-passwordHash');
    if (!technician) return res.status(404).json({ success: false, message: 'Technician not found' });
    res.json({ success: true, technician });
  } catch (error) { next(error); }
};

const getTickets = async (req, res, next) => {
  try {
    const { search, employee, technician, department, category, priority, status, from, to, page = 1, limit = 10 } = req.query;
    const filter = {};
    if (search) filter.$or = [{ ticketId: new RegExp(search, 'i') }, { subject: new RegExp(search, 'i') }];
    if (employee) filter.employeeId = employee;
    if (technician) filter.assignedTechnicianId = technician;
    if (category) filter.category = category;
    if (priority) filter.priority = priority;
    if (status) filter.status = status;
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to) filter.createdAt.$lte = new Date(to);
    }
    if (department) {
      const employees = await User.find({ role: 'EMPLOYEE', department }).select('_id');
      filter.employeeId = { $in: employees.map((item) => item._id) };
    }
    const skip = (Number(page) - 1) * Number(limit);
    const [tickets, total] = await Promise.all([
      Ticket.find(filter).populate('employeeId', 'fullName employeeId department email').populate('assignedTechnicianId', 'fullName technicianId specialization').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Ticket.countDocuments(filter)
    ]);
    res.json({ success: true, tickets, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (error) { next(error); }
};

const assignTicket = async (req, res, next) => {
  try {
    const { technicianId } = req.body;
    if (!technicianId) return res.status(400).json({ success: false, message: 'Select a technician' });
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    if (ticket.status !== 'OPEN') return res.status(400).json({ success: false, message: 'Only open tickets can be assigned' });
    const technician = await User.findOne({ _id: technicianId, role: 'TECHNICIAN', accountStatus: 'ACTIVE' });
    if (!technician) return res.status(400).json({ success: false, message: 'Technician is unavailable or inactive' });
    ticket.assignedTechnicianId = technician._id;
    ticket.status = 'ASSIGNED';
    ticket.assignedAt = new Date();
    await ticket.save();
    await addHistory({ ticket, actionType: 'TICKET_ASSIGNED', performedBy: 'hardcoded-admin', performedByRole: 'ADMIN', previousValue: 'OPEN', newValue: 'ASSIGNED', description: `Assigned to technician ${technician.fullName}` });
    const employee = await User.findById(ticket.employeeId);
    await sendEmail({ to: technician.email, subject: `Ticket ${ticket.ticketId} Assigned`, text: `Ticket ${ticket.ticketId} - ${ticket.subject} has been assigned to you.` });
    res.json({ success: true, message: 'Ticket assigned successfully', ticket });
  } catch (error) { next(error); }
};

const reassignTicket = async (req, res, next) => {
  try {
    const { technicianId, reason } = req.body;
    if (!technicianId) return res.status(400).json({ success: false, message: 'Select a technician' });
    if (!reason || reason.trim().length < 5) return res.status(400).json({ success: false, message: 'Reassignment reason is required' });
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    if (['CLOSED', 'RESOLVED'].includes(ticket.status)) return res.status(400).json({ success: false, message: 'Resolved or closed tickets cannot be reassigned' });
    const technician = await User.findOne({ _id: technicianId, role: 'TECHNICIAN', accountStatus: 'ACTIVE' });
    if (!technician) return res.status(400).json({ success: false, message: 'Technician is unavailable or inactive' });
    const previousTechnicianId = ticket.assignedTechnicianId;
    ticket.assignedTechnicianId = technician._id;
    ticket.status = 'ASSIGNED';
    ticket.assignedAt = new Date();
    await ticket.save();
    await addHistory({ ticket, actionType: 'TICKET_REASSIGNED', performedBy: 'hardcoded-admin', performedByRole: 'ADMIN', previousValue: previousTechnicianId, newValue: technician._id, description: reason.trim() });
    await sendEmail({ to: technician.email, subject: `Ticket ${ticket.ticketId} Reassigned`, text: `Ticket ${ticket.ticketId} - ${ticket.subject} has been reassigned to you.\nReason: ${reason.trim()}` });
    res.json({ success: true, message: 'Ticket reassigned successfully', ticket });
  } catch (error) { next(error); }
};

const changePriority = async (req, res, next) => {
  try {
    const { priority, reason } = req.body;
    if (!['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(priority)) return res.status(400).json({ success: false, message: 'Invalid priority' });
    if (!reason || reason.trim().length < 5) return res.status(400).json({ success: false, message: 'Priority change reason is required' });
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    const previous = ticket.priority;
    ticket.priority = priority;
    await ticket.save();
    await addHistory({ ticket, actionType: 'PRIORITY_CHANGED', performedBy: 'hardcoded-admin', performedByRole: 'ADMIN', previousValue: previous, newValue: priority, description: reason.trim() });
    res.json({ success: true, message: 'Priority updated successfully', ticket });
  } catch (error) { next(error); }
};

const getReports = async (req, res, next) => {
  try {
    const [category, priority, status, departments, technicianStats, feedback] = await Promise.all([
      Ticket.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Ticket.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Ticket.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Ticket.aggregate([
        { $lookup: { from: 'users', localField: 'employeeId', foreignField: '_id', as: 'employee' } },
        { $unwind: '$employee' },
        { $group: { _id: '$employee.department', count: { $sum: 1 } } }
      ]),
      Ticket.aggregate([
        { $match: { assignedTechnicianId: { $ne: null } } },
        { $lookup: { from: 'users', localField: 'assignedTechnicianId', foreignField: '_id', as: 'technician' } },
        { $unwind: '$technician' },
        { $group: { _id: '$technician.fullName', resolved: { $sum: { $cond: [{ $in: ['$status', ['RESOLVED', 'CLOSED']] }, 1, 0] } } } }
      ]),
      Ticket.aggregate([{ $match: { 'feedback.rating': { $exists: true } } }, { $group: { _id: null, average: { $avg: '$feedback.rating' }, count: { $sum: 1 } } }])
    ]);
    res.json({ success: true, reports: { category, priority, status, departments, technicianStats, satisfaction: feedback[0] || { average: 0, count: 0 } } });
  } catch (error) { next(error); }
};

module.exports = { getDashboard, getEmployees, updateEmployeeStatus, createTechnician, getTechnicians, updateTechnician, updateTechnicianStatus, getTickets, assignTicket, reassignTicket, changePriority, getReports };
