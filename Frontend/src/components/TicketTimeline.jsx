import React from 'react';
const TicketTimeline = ({ history = [] }) => (
  <div className="timeline">
    {history.length === 0 && <p className="empty-state">No activity recorded yet.</p>}
    {history.map((item) => (
      <div className="timeline-item" key={item._id}>
        <div className="timeline-dot"/>
        <div><strong>{item.actionType.replaceAll('_',' ')}</strong><p>{item.description}</p><small>{new Date(item.createdAt).toLocaleString()} · {item.performedByRole}</small></div>
      </div>
    ))}
  </div>
);
export default TicketTimeline;
