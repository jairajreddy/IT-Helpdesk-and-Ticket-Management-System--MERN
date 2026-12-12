/* eslint-disable react-hooks/exhaustive-deps */
import React,{useEffect,useState}from'react';
import api from '../../services/api';
import DashboardLayout from '../../components/DashboardLayout';
import TicketCard from '../../components/TicketCard';

const MyTickets=()=>{
 const [tickets,setTickets]=useState([]);const [filters,setFilters]=useState({search:'',category:'',priority:'',status:''});
 const load=async()=>{const {data}=await api.get('/tickets/my-tickets',{params:filters});setTickets(data.tickets)};
 useEffect(()=>{load()},[]);
 const update=(key,value)=>setFilters({...filters,[key]:value});
 return <DashboardLayout><h1>My Tickets</h1><div className="filter-row"><input placeholder="Search ticket ID or subject" value={filters.search} onChange={e=>update('search',e.target.value)} /><select value={filters.category} onChange={e=>update('category',e.target.value)}><option value="">All categories</option><option>Hardware Issues</option><option>Software Issues</option><option>Network and Internet</option><option>Account and Access</option><option>Email Issues</option><option>Operating System Issues</option><option>Printer and Scanner</option><option>Security Issues</option><option>Other</option></select><select value={filters.priority} onChange={e=>update('priority',e.target.value)}><option value="">All priorities</option><option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>CRITICAL</option></select><select value={filters.status} onChange={e=>update('status',e.target.value)}><option value="">All statuses</option><option>OPEN</option><option>ASSIGNED</option><option>IN_PROGRESS</option><option>WAITING_FOR_USER</option><option>RESOLVED</option><option>CLOSED</option><option>REOPENED</option></select><button className="button button-primary" onClick={load}>Apply</button></div><div className="ticket-list">{tickets.map(ticket=><TicketCard key={ticket._id} ticket={ticket}/>)}</div>{tickets.length===0&&<p className="empty-state">No tickets match this view.</p>}</DashboardLayout>;
};
export default MyTickets;
