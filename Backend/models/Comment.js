const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  ticketId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket', required: true, index: true },
  authorId: { type: mongoose.Schema.Types.Mixed, required: true },
  authorRole: { type: String, required: true, enum: ['EMPLOYEE', 'TECHNICIAN', 'ADMIN'] },
  message: { type: String, required: true, maxlength: 2000, trim: true },
  visibility: { type: String, required: true, enum: ['PUBLIC', 'INTERNAL'] }
}, { timestamps: true });

module.exports = mongoose.model('Comment', commentSchema);
