import React,{useEffect,useState} from 'react';
import api from '../../services/api';
import DashboardLayout from '../../components/DashboardLayout';
import TicketCard from '../../components/TicketCard';

const ResolutionHistory=()=>{const [tickets,setTickets]=useState([]);useEffect(()=>{api.get('/technician/resolution-history').then(({data})=>setTickets(data.tickets))},[]);return <DashboardLayout><h1>Resolution History</h1><div className="ticket-list">{tickets.map(ticket=><TicketCard key={ticket._id} ticket={ticket} basePath="/technician/tickets"/>)} </div>{tickets.length===0&&<p className="empty-state">No resolved tickets yet.</p>}</DashboardLayout>;};
export default ResolutionHistory;
