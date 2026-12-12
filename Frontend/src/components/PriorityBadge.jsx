import React from 'react';
const PriorityBadge = ({ priority }) => <span className={`priority-badge priority-${String(priority).toLowerCase()}`}>{priority}</span>;
export default PriorityBadge;
