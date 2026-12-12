import React,{useEffect,useState} from 'react';
import api from '../../services/api';
import DashboardLayout from '../../components/DashboardLayout';

const TechnicianDashboard=()=>{
 const [stats,setStats]=useState({});const [error,setError]=useState('');
 useEffect(()=>{api.get('/technician/dashboard').then(({data})=>setStats(data.statistics)).catch(err=>setError(err.response?.data?.message||'Unable to load dashboard'))},[]);
 const cards=[['Total','total'],['Pending','assigned'],['In Progress','inProgress'],['Awaiting User','waiting'],['Resolved','resolved'],['Closed','closed'],['High','high'],['Critical','critical']];
 return <DashboardLayout><h1>Technician Dashboard</h1>{error&&<div className="alert alert-error">{error}</div>}<div className="stat-grid">{cards.map(([label,key])=><article className="stat-card" key={key}><span>{label}</span><strong>{stats[key]||0}</strong></article>)}</div></DashboardLayout>;
};
export default TechnicianDashboard;
