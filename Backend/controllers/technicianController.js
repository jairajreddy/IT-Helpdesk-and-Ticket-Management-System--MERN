const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');
const User = require('../models/User');
const fs = require('fs');
const { addHistory } = require('../services/ticketService');
const { sendEmail } = require('../services/emailService');
const { validateFileSignature } = require('../middleware/uploadMiddleware');

const ensureTechnicianReady = (req, res) => {
  if (req.user.role !== 'TECHNICIAN') {
    res.status(403).json({ success: false, message: 'Technician access required' });
    return false;
  }
  if (req.user.mustChangePassword) {
    res.status(403).json({ success: false, message: 'Change your temporary password before using technician features' });
    return false;
  }
  return true;
};

const getDashboard = async (req, res, next) => {
  try {
    if (!ensureTechnicianReady(req, res)) return;
    const base = { assignedTechnicianId: req.user._id };
    const [total, assigned, inProgress, waiting, resolved, closed, high, critical] = await Promise.all([
      Ticket.countDocuments(base),
      Ticket.countDocuments({ ...base, status: 'ASSIGNED' }),
      Ticket.countDocuments({ ...base, status: 'IN_PROGRESS' }),
      Ticket.countDocuments({ ...base, status: 'WAITING_FOR_USER' }),
      Ticket.countDocuments({ ...base, status: 'RESOLVED' }),
      Ticket.countDocuments({ ...base, status: 'CLOSED' }),
      Ticket.countDocuments({ ...base, priority: 'HIGH' }),
      Ticket.countDocuments({ ...base, priority: 'CRITICAL' })
    ]);
    res.json({ success: true, statistics: { total, assigned, inProgress, waiting, resolved, closed, high, critical } });
  } catch (error) { next(error); }
};

const getTickets = async (req, res, next) => {
  try {
    if (!ensureTechnicianReady(req, res)) return;
    const { search, category, priority, status, sort = 'createdAt', page = 1, limit = 10 } = req.query;
    const filter = { assignedTechnicianId: req.user._id };
    if (search) filter.$or = [{ ticketId: new RegExp(search, 'i') }, { subject: new RegExp(search, 'i') }];
    if (category) filter.category = category;
    if (priority) filter.priority = priority;
    if (status) filter.status = status;
    const sortValue = sort === 'priority' ? { priority: -1, createdAt: -1 } : { createdAt: -1 };
    const skip = (Number(page) - 1) * Number(limit);
    const [tickets, total] = await Promise.all([
      Ticket.find(filter).populate('employeeId', 'fullName employeeId email mobile department').sort(sortValue).skip(skip).limit(Number(limit)),
      Ticket.countDocuments(filter)
    ]);
    res.json({ success: true, tickets, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (error) { next(error); }
};

const updateStatus = async (req, res, next) => {
  try {
    if (!ensureTechnicianReady(req, res)) return;
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    if (String(ticket.assignedTechnicianId) !== String(req.user._id)) return res.status(403).json({ success: false, message: 'This ticket is not assigned to you' });
    const { status, reason = '' } = req.body;
    const allowed = {
      ASSIGNED: ['IN_PROGRESS'],
      IN_PROGRESS: ['WAITING_FOR_USER', 'RESOLVED'],
      WAITING_FOR_USER: ['IN_PROGRESS'],
      REOPENED: ['IN_PROGRESS']
    };
    if (!allowed[ticket.status]?.includes(status)) return res.status(400).json({ success: false, message: `Invalid status transition from ${ticket.status} to ${status}` });
    const previous = ticket.status;
    ticket.status = status;
    if (status === 'IN_PROGRESS' && !ticket.startedAt) ticket.startedAt = new Date();
    await ticket.save();
    await addHistory({ ticket, actionType: 'STATUS_CHANGED', performedBy: req.user._id, performedByRole: 'TECHNICIAN', previousValue: previous, newValue: status, description: reason.trim() || `Status changed from ${previous} to ${status}` });
    if (status === 'WAITING_FOR_USER') {
      const employee = await User.findById(ticket.employeeId);
      await sendEmail({
        to: employee?.email,
        subject: `Action needed for Ticket ${ticket.ticketId}`,
        text: `Hello ${employee?.fullName || 'Employee'},\n\nTicket ${ticket.ticketId} - ${ticket.subject} is awaiting your response.\nPlease review the ticket comments and respond.\nStatus: Waiting for User\n\nRegards,\nIT Helpdesk Team`
      });
    }
    res.json({ success: true, message: 'Ticket status updated', ticket });
  } catch (error) { next(error); }
};

const addNote = async (req, res, next) => {
  try {
    if (!ensureTechnicianReady(req, res)) return;
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    if (String(ticket.assignedTechnicianId) !== String(req.user._id)) return res.status(403).json({ success: false, message: 'This ticket is not assigned to you' });
    const { message } = req.body;
    if (!message || !message.trim()) return res.status(400).json({ success: false, message: 'Internal note is required' });
    await Comment.create({ ticketId: ticket._id, authorId: req.user._id, authorRole: 'TECHNICIAN', message: message.trim(), visibility: 'INTERNAL' });
    await addHistory({ ticket, actionType: 'INTERNAL_NOTE', performedBy: req.user._id, performedByRole: 'TECHNICIAN', description: 'Private troubleshooting note added', visibility: 'INTERNAL' });
    res.status(201).json({ success: true, message: 'Internal note added' });
  } catch (error) { next(error); }
};

const resolveTicket = async (req, res, next) => {
  try {
    if (!ensureTechnicianReady(req, res)) return;
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    if (String(ticket.assignedTechnicianId) !== String(req.user._id)) return res.status(403).json({ success: false, message: 'This ticket is not assigned to you' });
    if (!['IN_PROGRESS', 'REOPENED'].includes(ticket.status)) return res.status(400).json({ success: false, message: 'Ticket must be in an active working status before resolution' });
    const { rootCause, troubleshootingSteps = '', finalSolution, attachmentIds = [] } = req.body;
    if (!rootCause || !rootCause.trim()) return res.status(400).json({ success: false, message: 'Root cause is required' });
    if (!finalSolution || finalSolution.trim().length < 20) return res.status(400).json({ success: false, message: 'Final solution must contain at least 20 characters' });
    for (const file of req.files || []) {
      if (!validateFileSignature(file)) {
        for (const uploaded of req.files || []) {
          if (fs.existsSync(uploaded.path)) fs.unlinkSync(uploaded.path);
        }
        return res.status(400).json({ success: false, message: 'Resolution attachment signature is invalid' });
      }
    }
    const resolutionAttachments = (req.files || []).map((file) => ({
      originalName: file.originalname,
      storedName: file.filename,
      mimeType: file.mimetype,
      size: file.size,
      path: file.path,
      uploadedBy: req.user._id
    }));
    const previous = ticket.status;
    ticket.status = 'RESOLVED';
    ticket.resolvedAt = new Date();
    ticket.resolution = {
      rootCause: rootCause.trim(),
      troubleshootingSteps: troubleshootingSteps.trim(),
      finalSolution: finalSolution.trim(),
      resolvedBy: req.user._id,
      resolvedDate: new Date(),
      attachments: resolutionAttachments
    };
    await ticket.save();
    await addHistory({ ticket, actionType: 'RESOLUTION_SUBMITTED', performedBy: req.user._id, performedByRole: 'TECHNICIAN', previousValue: previous, newValue: 'RESOLVED', description: 'Technician submitted ticket resolution' });
    const employee = await User.findById(ticket.employeeId);
    await sendEmail({
      to: employee?.email,
      subject: `Ticket ${ticket.ticketId} Resolved`,
      text: `Hello ${employee?.fullName || 'Employee'},\n\nTicket ${ticket.ticketId} - ${ticket.subject} has been resolved.\nPlease review the resolution and confirm closure.\nStatus: Resolved\n\nRegards,\nIT Helpdesk Team`
    });
    res.json({ success: true, message: 'Ticket resolved successfully', ticket });
  } catch (error) { next(error); }
};

const getResolutionHistory = async (req, res, next) => {
  try {
    if (!ensureTechnicianReady(req, res)) return;
    const tickets = await Ticket.find({ assignedTechnicianId: req.user._id, status: { $in: ['RESOLVED', 'CLOSED'] } })
      .populate('employeeId', 'fullName employeeId department')
      .sort({ resolvedAt: -1 });
    res.json({ success: true, tickets });
  } catch (error) { next(error); }
};

const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-passwordHash');
    res.json({ success: true, user });
  } catch (error) { next(error); }
};

const updateProfile = async (req, res, next) => {
  try {
    const { mobile } = req.body;
    if (!mobile || !/^\d{10}$/.test(String(mobile))) {
      return res.status(400).json({ success: false, message: 'Mobile number must contain exactly 10 digits' });
    }
    const user = await User.findByIdAndUpdate(req.user._id, { mobile: String(mobile) }, { new: true, runValidators: true }).select('-passwordHash');
    res.json({ success: true, user });
  } catch (error) { next(error); }
};

module.exports = { getDashboard, getTickets, updateStatus, addNote, resolveTicket, getResolutionHistory, getProfile, updateProfile };
