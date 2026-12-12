const mongoose = require('mongoose');

const ticketHistorySchema = new mongoose.Schema({
  ticketId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket', required: true, index: true },
  actionType: { type: String, required: true },
  performedBy: { type: mongoose.Schema.Types.Mixed, required: true },
  performedByRole: { type: String, required: true, enum: ['EMPLOYEE', 'TECHNICIAN', 'ADMIN'] },
  previousValue: mongoose.Schema.Types.Mixed,
  newValue: mongoose.Schema.Types.Mixed,
  description: { type: String, required: true },
  visibility: { type: String, enum: ['PUBLIC', 'INTERNAL'], default: 'PUBLIC' }
}, { timestamps: true });

module.exports = mongoose.model('TicketHistory', ticketHistorySchema);
