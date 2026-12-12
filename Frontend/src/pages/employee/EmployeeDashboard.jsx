import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import DashboardLayout from '../../components/DashboardLayout';

const EmployeeDashboard = () => {
  const [stats,setStats]=useState({});
  const [loading,setLoading]=useState(true);
  useEffect(()=>{ api.get('/users/dashboard').then(({data})=>setStats(data.statistics)).finally(()=>setLoading(false)); },[]);
  const cards=[['Total Tickets','total'],['Open','open'],['Assigned','assigned'],['In Progress','inProgress'],['Resolved','resolved'],['Closed','closed'],['Reopened','reopened']];
  return <DashboardLayout><h1>Employee Dashboard</h1>{loading?<p className="loading">Loading dashboard...</p>:<div className="stat-grid">{cards.map(([label,key])=><article className="stat-card" key={key}><span>{label}</span><strong>{stats[key]||0}</strong></article>)}</div>}</DashboardLayout>;
};
export default EmployeeDashboard;
