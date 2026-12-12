const Counter = require('../models/Counter');
const TicketHistory = require('../models/TicketHistory');

const nextTicketId = async () => {
  const counter = await Counter.findOneAndUpdate(
    { name: 'ticketId' },
    { $inc: { sequence: 1 } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  return `TKT-${String(counter.sequence).padStart(6, '0')}`;
};

const addHistory = async ({
  ticket,
  actionType,
  performedBy,
  performedByRole,
  previousValue,
  newValue,
  description,
  visibility = 'PUBLIC'
}) => TicketHistory.create({
  ticketId: ticket._id,
  actionType,
  performedBy,
  performedByRole,
  previousValue,
  newValue,
  description,
  visibility
});

module.exports = { nextTicketId, addHistory };
