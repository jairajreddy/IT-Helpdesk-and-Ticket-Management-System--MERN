import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const linksByRole = {
  EMPLOYEE: [['Dashboard','/employee/dashboard'],['Raise Ticket','/employee/tickets/new'],['My Tickets','/employee/tickets'],['Profile','/employee/profile']],
  TECHNICIAN: [['Dashboard','/technician/dashboard'],['Assigned Tickets','/technician/tickets'],['Resolution History','/technician/resolutions'],['Profile','/technician/profile']],
  ADMIN: [['Dashboard','/admin/dashboard'],['Employees','/admin/employees'],['Technicians','/admin/technicians'],['Tickets','/admin/tickets'],['Reports','/admin/reports']]
};

const Sidebar = () => {
  const { user } = useAuth();
  return (
    <aside className="sidebar">
      <div className="sidebar-brand"><span className="brand-mark">IT</span> Helpdesk</div>
      <nav>{(linksByRole[user?.role] || []).map(([label, path]) => (
        <NavLink key={path} to={path} className={({ isActive }) => isActive ? 'active' : ''}>{label}</NavLink>
      ))}</nav>
    </aside>
  );
};

export default Sidebar;
