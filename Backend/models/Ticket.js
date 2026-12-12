const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema({
  originalName: String,
  storedName: String,
  mimeType: String,
  size: Number,
  path: String,
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  uploadedAt: { type: Date, default: Date.now }
}, { _id: true });

const ticketSchema = new mongoose.Schema({
  ticketId: { type: String, required: true, unique: true, index: true },
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  assignedTechnicianId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  subject: { type: String, required: true, minlength: 5, maxlength: 100, trim: true },
  description: { type: String, required: true, minlength: 20, maxlength: 2000, trim: true },
  category: { type: String, required: true, enum: ['Hardware Issues', 'Software Issues', 'Network and Internet', 'Account and Access', 'Email Issues', 'Operating System Issues', 'Printer and Scanner', 'Security Issues', 'Other'] },
  priority: { type: String, required: true, enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
  status: { type: String, required: true, enum: ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_FOR_USER', 'RESOLVED', 'CLOSED', 'REOPENED'], default: 'OPEN', index: true },
  deviceType: { type: String, required: true, enum: ['Laptop', 'Desktop', 'Printer', 'Mobile Device', 'Network Device', 'Other'] },
  operatingSystem: { type: String, required: true, enum: ['Windows 10', 'Windows 11', 'macOS', 'Linux', 'Other', 'Not Applicable'] },
  attachments: [attachmentSchema],
  assignedAt: Date,
  startedAt: Date,
  resolvedAt: Date,
  closedAt: Date,
  resolution: {
    rootCause: String,
    troubleshootingSteps: String,
    finalSolution: String,
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolvedDate: Date,
    attachments: [attachmentSchema]
  },
  reopenCount: { type: Number, default: 0 },
  feedback: {
    rating: { type: Number, min: 1, max: 5 },
    feedbackMessage: String,
    submittedDate: Date
  }
}, { timestamps: true });

ticketSchema.index({ status: 1, priority: 1, createdAt: -1 });

module.exports = mongoose.model('Ticket', ticketSchema);
