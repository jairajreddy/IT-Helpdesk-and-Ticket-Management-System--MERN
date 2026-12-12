import React from 'react';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

const DashboardLayout = ({ children }) => (
  <div className="dashboard-shell">
    <Sidebar/>
    <div className="dashboard-main">
      <Navbar/>
      <main className="dashboard-content">{children}</main>
    </div>
  </div>
);

export default DashboardLayout;
