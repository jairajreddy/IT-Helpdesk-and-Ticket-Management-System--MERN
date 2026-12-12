const path = require('path');
const fs = require('fs');
const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');
const TicketHistory = require('../models/TicketHistory');
const User = require('../models/User');
const { nextTicketId, addHistory } = require('../services/ticketService');
const { sendEmail } = require('../services/emailService');
const { validateFileSignature } = require('../middleware/uploadMiddleware');

const categories = ['Hardware Issues', 'Software Issues', 'Network and Internet', 'Account and Access', 'Email Issues', 'Operating System Issues', 'Printer and Scanner', 'Security Issues', 'Other'];
const priorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const deviceTypes = ['Laptop', 'Desktop', 'Printer', 'Mobile Device', 'Network Device', 'Other'];
const operatingSystems = ['Windows 10', 'Windows 11', 'macOS', 'Linux', 'Other', 'Not Applicable'];

const createTicket = async (req, res, next) => {
  try {
    if (req.user.role !== 'EMPLOYEE') return res.status(403).json({ success: false, message: 'Only employees can raise tickets' });
    const { subject, category, description, priority, deviceType, operatingSystem } = req.body;
    if (!subject || subject.trim().length < 5 || subject.trim().length > 100) return res.status(400).json({ success: false, message: 'Subject must contain 5-100 characters' });
    if (!categories.includes(category)) return res.status(400).json({ success: false, message: 'Select a valid category' });
    if (!description || description.trim().length < 20 || description.trim().length > 2000) return res.status(400).json({ success: false, message: 'Description must contain 20-2000 characters' });
    if (!priorities.includes(priority)) return res.status(400).json({ success: false, message: 'Select a valid priority' });
    if (!deviceTypes.includes(deviceType)) return res.status(400).json({ success: false, message: 'Select a valid device type' });
    if (!operatingSystems.includes(operatingSystem)) return res.status(400).json({ success: false, message: 'Select a valid operating system' });

    const ticketId = await nextTicketId();
    for (const file of req.files || []) {
      if (!validateFileSignature(file)) {
        for (const uploaded of req.files || []) {
          if (fs.existsSync(uploaded.path)) fs.unlinkSync(uploaded.path);
        }
        return res.status(400).json({ success: false, message: 'Attachment file signature is invalid' });
      }
    }
    const attachments = (req.files || []).map((file) => ({
      originalName: file.originalname,
      storedName: file.filename,
      mimeType: file.mimetype,
      size: file.size,
      path: file.path,
      uploadedBy: req.user._id
    }));
    const ticket = await Ticket.create({
      ticketId,
      employeeId: req.user._id,
      subject: subject.trim(),
      category,
      description: description.trim(),
      priority,
      deviceType,
      operatingSystem,
      attachments,
      status: 'OPEN',
      assignedTechnicianId: null
    });
    await addHistory({
      ticket,
      actionType: 'TICKET_CREATED',
      performedBy: req.user._id,
      performedByRole: 'EMPLOYEE',
      newValue: 'OPEN',
      description: 'Support ticket created'
    });
    await sendEmail({
      to: req.user.email,
      subject: `Support Ticket ${ticket.ticketId} Created`,
      text: `Hello ${req.user.fullName},\n\nYour support ticket has been created.\nTicket ID: ${ticket.ticketId}\nSubject: ${ticket.subject}\nPriority: ${ticket.priority}\nStatus: OPEN\n\nRegards,\nIT Helpdesk Team`
    });
    res.status(201).json({ success: true, message: 'Ticket submitted successfully', ticket });
  } catch (error) { next(error); }
};

const getMyTickets = async (req, res, next) => {
  try {
    const { search, category, priority, status, sort = 'desc', page = 1, limit = 10 } = req.query;
    const filter = { employeeId: req.user._id };
    if (search) filter.$or = [{ ticketId: new RegExp(search, 'i') }, { subject: new RegExp(search, 'i') }];
    if (category) filter.category = category;
    if (priority) filter.priority = priority;
    if (status) filter.status = status;
    const skip = (Number(page) - 1) * Number(limit);
    const [tickets, total] = await Promise.all([
      Ticket.find(filter).populate('assignedTechnicianId', 'fullName technicianId specialization email mobile').sort({ createdAt: sort === 'asc' ? 1 : -1 }).skip(skip).limit(Number(limit)),
      Ticket.countDocuments(filter)
    ]);
    res.json({ success: true, tickets, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (error) { next(error); }
};

const getTicketById = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id).populate('employeeId', 'fullName employeeId email mobile department').populate('assignedTechnicianId', 'fullName technicianId email mobile specialization');
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    const isOwner = String(ticket.employeeId._id) === String(req.user._id);
    const isAssigned = ticket.assignedTechnicianId && String(ticket.assignedTechnicianId._id) === String(req.user._id);
    if (req.user.role === 'EMPLOYEE' && !isOwner) return res.status(403).json({ success: false, message: 'You cannot access this ticket' });
    if (req.user.role === 'TECHNICIAN' && !isAssigned) return res.status(403).json({ success: false, message: 'This ticket is not assigned to you' });
    res.json({ success: true, ticket });
  } catch (error) { next(error); }
};

const getHistory = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    if (req.user.role === 'EMPLOYEE' && String(ticket.employeeId) !== String(req.user._id)) return res.status(403).json({ success: false, message: 'Unauthorized ticket history access' });
    if (req.user.role === 'TECHNICIAN' && String(ticket.assignedTechnicianId) !== String(req.user._id)) return res.status(403).json({ success: false, message: 'Unauthorized ticket history access' });
    const filter = { ticketId: ticket._id };
    if (req.user.role === 'EMPLOYEE') filter.visibility = 'PUBLIC';
    const history = await TicketHistory.find(filter).sort({ createdAt: 1 });
    res.json({ success: true, history });
  } catch (error) { next(error); }
};

const getComments = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    if (req.user.role === 'EMPLOYEE' && String(ticket.employeeId) !== String(req.user._id)) return res.status(403).json({ success: false, message: 'Unauthorized comment access' });
    if (req.user.role === 'TECHNICIAN' && String(ticket.assignedTechnicianId) !== String(req.user._id)) return res.status(403).json({ success: false, message: 'Unauthorized comment access' });
    const filter = { ticketId: ticket._id };
    if (req.user.role === 'EMPLOYEE') filter.visibility = 'PUBLIC';
    const comments = await Comment.find(filter).populate('authorId', 'fullName role').sort({ createdAt: 1 });
    res.json({ success: true, comments });
  } catch (error) { next(error); }
};

const addComment = async (req, res, next) => {
  try {
    const { message, visibility = 'PUBLIC' } = req.body;
    if (!message || message.trim().length > 2000) return res.status(400).json({ success: false, message: 'Comment is required and must not exceed 2000 characters' });
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    if (req.user.role === 'EMPLOYEE' && String(ticket.employeeId) !== String(req.user._id)) return res.status(403).json({ success: false, message: 'Unauthorized comment access' });
    if (req.user.role === 'TECHNICIAN' && String(ticket.assignedTechnicianId) !== String(req.user._id)) return res.status(403).json({ success: false, message: 'Unauthorized comment access' });
    if (req.user.role === 'EMPLOYEE' && visibility === 'INTERNAL') return res.status(403).json({ success: false, message: 'Employees cannot create internal notes' });

    const commentVisibility = req.user.role === 'TECHNICIAN' && visibility === 'INTERNAL' ? 'INTERNAL' : 'PUBLIC';
    await Comment.create({ ticketId: ticket._id, authorId: req.user.role === 'ADMIN' ? req.user.id : req.user._id, authorRole: req.user.role, message: message.trim(), visibility: commentVisibility });
    await addHistory({
      ticket,
      actionType: commentVisibility === 'INTERNAL' ? 'INTERNAL_NOTE' : 'PUBLIC_COMMENT',
      performedBy: req.user.role === 'ADMIN' ? req.user.id : req.user._id,
      performedByRole: req.user.role,
      description: commentVisibility === 'INTERNAL' ? 'Internal technician note added' : 'Public comment added',
      visibility: commentVisibility
    });
    res.status(201).json({ success: true, message: 'Comment added successfully' });
  } catch (error) { next(error); }
};

const reopenTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    if (String(ticket.employeeId) !== String(req.user._id)) return res.status(403).json({ success: false, message: 'Only the ticket owner can reopen it' });
    if (ticket.status !== 'RESOLVED') return res.status(400).json({ success: false, message: 'Only resolved tickets can be reopened' });
    if (!req.body.reason || req.body.reason.trim().length < 5) return res.status(400).json({ success: false, message: 'A reopening reason is required' });

    const previous = ticket.status;
    ticket.status = 'REOPENED';
    ticket.reopenCount += 1;
    await ticket.save();
    await addHistory({ ticket, actionType: 'TICKET_REOPENED', performedBy: req.user._id, performedByRole: 'EMPLOYEE', previousValue: previous, newValue: 'REOPENED', description: req.body.reason.trim() });
    await User.findById(ticket.assignedTechnicianId).then((technician) => technician && sendEmail({
      to: technician.email,
      subject: `Ticket ${ticket.ticketId} Reopened`,
      text: `Ticket ${ticket.ticketId} - ${ticket.subject} was reopened.\nReason: ${req.body.reason.trim()}`
    }));
    res.json({ success: true, message: 'Ticket reopened successfully', ticket });
  } catch (error) { next(error); }
};

const closeTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    if (String(ticket.employeeId) !== String(req.user._id)) return res.status(403).json({ success: false, message: 'Only the ticket owner can close it' });
    if (ticket.status !== 'RESOLVED') return res.status(400).json({ success: false, message: 'Only resolved tickets can be confirmed closed' });
    const previous = ticket.status;
    ticket.status = 'CLOSED';
    ticket.closedAt = new Date();
    await ticket.save();
    await addHistory({ ticket, actionType: 'TICKET_CLOSED', performedBy: req.user._id, performedByRole: 'EMPLOYEE', previousValue: previous, newValue: 'CLOSED', description: 'Employee confirmed resolution and closed the ticket' });
    res.json({ success: true, message: 'Ticket closed successfully', ticket });
  } catch (error) { next(error); }
};

const submitFeedback = async (req, res, next) => {
  try {
    const { rating, feedbackMessage = '' } = req.body;
    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) return res.status(400).json({ success: false, message: 'Rating must be from 1 to 5' });
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    if (String(ticket.employeeId) !== String(req.user._id)) return res.status(403).json({ success: false, message: 'Only the ticket owner can submit feedback' });
    if (ticket.status !== 'CLOSED') return res.status(400).json({ success: false, message: 'Feedback is available only after closing' });
    if (ticket.feedback?.rating) return res.status(409).json({ success: false, message: 'Feedback has already been submitted' });
    ticket.feedback = { rating: numericRating, feedbackMessage: String(feedbackMessage).slice(0, 1000), submittedDate: new Date() };
    await ticket.save();
    await addHistory({ ticket, actionType: 'FEEDBACK_SUBMITTED', performedBy: req.user._id, performedByRole: 'EMPLOYEE', newValue: numericRating, description: 'Employee submitted ticket feedback' });
    res.json({ success: true, message: 'Feedback submitted successfully' });
  } catch (error) { next(error); }
};

const downloadAttachment = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    const isOwner = String(ticket.employeeId) === String(req.user._id);
    const isAssigned = ticket.assignedTechnicianId && String(ticket.assignedTechnicianId) === String(req.user._id);
    if (req.user.role === 'EMPLOYEE' && !isOwner) return res.status(403).json({ success: false, message: 'Unauthorized attachment access' });
    if (req.user.role === 'TECHNICIAN' && !isAssigned) return res.status(403).json({ success: false, message: 'Unauthorized attachment access' });
    const attachment = ticket.attachments.id(req.params.attachmentId);
    if (!attachment) return res.status(404).json({ success: false, message: 'Attachment not found' });
    if (!fs.existsSync(attachment.path)) return res.status(404).json({ success: false, message: 'Attachment file is missing' });
    res.download(path.resolve(attachment.path), attachment.originalName);
  } catch (error) { next(error); }
};

module.exports = { createTicket, getMyTickets, getTicketById, getHistory, getComments, addComment, reopenTicket, closeTicket, submitFeedback, downloadAttachment };
