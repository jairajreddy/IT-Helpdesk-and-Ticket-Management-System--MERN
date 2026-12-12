/* eslint-disable react-hooks/exhaustive-deps */
import React,{useEffect,useState}from'react';
import api from '../../services/api';
import DashboardLayout from '../../components/DashboardLayout';
import TicketCard from '../../components/TicketCard';

const AssignedTickets=()=>{
 const [tickets,setTickets]=useState([]);
 const [filters,setFilters]=useState({search:'',category:'',priority:'',status:''});
 const load=async()=>{const {data}=await api.get('/technician/tickets',{params:filters});setTickets(data.tickets)};
 useEffect(()=>{load()},[]);
 return <DashboardLayout><h1>Assigned Tickets</h1><div className="filter-row"><input placeholder="Search" value={filters.search} onChange={e=>setFilters({...filters,search:e.target.value})}/><select value={filters.category} onChange={e=>setFilters({...filters,category:e.target.value})}><option value="">All categories</option><option>Hardware Issues</option><option>Software Issues</option><option>Network and Internet</option><option>Account and Access</option><option>Email Issues</option><option>Operating System Issues</option><option>Printer and Scanner</option><option>Security Issues</option><option>Other</option></select><select value={filters.priority} onChange={e=>setFilters({...filters,priority:e.target.value})}><option value="">All priorities</option><option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>CRITICAL</option></select><select value={filters.status} onChange={e=>setFilters({...filters,status:e.target.value})}><option value="">All statuses</option><option>ASSIGNED</option><option>IN_PROGRESS</option><option>WAITING_FOR_USER</option><option>RESOLVED</option><option>REOPENED</option></select><button className="button button-primary" onClick={load}>Apply</button></div><div className="ticket-list">{tickets.map(ticket=><TicketCard key={ticket._id} ticket={ticket} basePath="/technician/tickets"/>)}</div>{tickets.length===0&&<p className="empty-state">No assigned tickets.</p>}</DashboardLayout>;
};
export default AssignedTickets;
