import React from 'react';
const StatusBadge = ({ status }) => <span className={`status-badge status-${String(status).toLowerCase().replaceAll('_','-')}`}>{status}</span>;
export default StatusBadge;
