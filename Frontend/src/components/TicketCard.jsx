import React from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import PriorityBadge from './PriorityBadge';
const TicketCard = ({ ticket, basePath = '/employee/tickets' }) => (
  <Link className="ticket-card" to={`${basePath}/${ticket._id}`}>
    <div><strong>{ticket.ticketId}</strong><h3>{ticket.subject}</h3><p>{ticket.category}</p></div>
    <div className="ticket-card-badges"><PriorityBadge priority={ticket.priority}/><StatusBadge status={ticket.status}/></div>
  </Link>
);
export default TicketCard;
