/* eslint-disable react-hooks/exhaustive-deps */
import React,{useEffect,useState}from'react';
import {useParams} from 'react-router-dom';
import api from '../../services/api';
import DashboardLayout from '../../components/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import PriorityBadge from '../../components/PriorityBadge';
import TicketTimeline from '../../components/TicketTimeline';

const TicketDetails=()=>{
 const {id}=useParams();const [ticket,setTicket]=useState(null);const [history,setHistory]=useState([]);const [comments,setComments]=useState([]);const [message,setMessage]=useState('');const [reason,setReason]=useState('');const [rating,setRating]=useState(5);const [feedback,setFeedback]=useState('');
 const load=async()=>{const [{data:t},{data:h},{data:c}]=await Promise.all([api.get(`/tickets/${id}`),api.get(`/tickets/${id}/history`),api.get(`/tickets/${id}/comments`)]);setTicket(t.ticket);setHistory(h.history);setComments(c.comments)};
 useEffect(()=>{load()},[id]);
 const addComment=async(e)=>{e.preventDefault();await api.post(`/tickets/${id}/comments`,{message,visibility:'PUBLIC'});setMessage('');load()};
 const reopen=async()=>{await api.patch(`/tickets/${id}/reopen`,{reason});load()};
 const close=async()=>{await api.patch(`/tickets/${id}/close`);load()};
 const submitFeedback=async()=>{await api.post(`/tickets/${id}/feedback`,{rating,feedbackMessage:feedback});load()};
 if(!ticket)return <DashboardLayout><p className="loading">Loading ticket...</p></DashboardLayout>;
 return <DashboardLayout><div className="title-row"><div><p>{ticket.ticketId}</p><h1>{ticket.subject}</h1></div><div><PriorityBadge priority={ticket.priority}/><StatusBadge status={ticket.status}/></div></div>
 <div className="detail-grid"><section className="panel"><h2>Issue Details</h2><p>{ticket.description}</p><dl><dt>Category</dt><dd>{ticket.category}</dd><dt>Device</dt><dd>{ticket.deviceType}</dd><dt>Operating System</dt><dd>{ticket.operatingSystem}</dd><dt>Assigned Technician</dt><dd>{ticket.assignedTechnicianId?.fullName||'Not assigned yet'}</dd></dl></section>
 <section className="panel"><h2>Activity History</h2><TicketTimeline history={history}/></section></div>
 {ticket.resolution?.finalSolution&&<section className="panel"><h2>Resolution</h2><dl><dt>Root Cause</dt><dd>{ticket.resolution.rootCause}</dd><dt>Troubleshooting Steps</dt><dd>{ticket.resolution.troubleshootingSteps||'Not provided'}</dd><dt>Final Solution</dt><dd>{ticket.resolution.finalSolution}</dd></dl></section>}
 <section className="panel"><h2>Comments</h2>{comments.map(c=><article className="comment" key={c._id}><strong>{c.authorRole}</strong><p>{c.message}</p></article>)}<form className="form" onSubmit={addComment}><textarea value={message} onChange={e=>setMessage(e.target.value)} placeholder="Add a public response" required/><button className="button button-primary">Send Comment</button></form></section>
 {ticket.status==='RESOLVED'&&<section className="panel action-panel"><h2>Resolution Confirmation</h2><button className="button button-primary" onClick={close}>Confirm Resolution</button><label>Reopen reason<input value={reason} onChange={e=>setReason(e.target.value)} placeholder="Explain why the issue remains unresolved"/></label><button className="button button-secondary" onClick={reopen}>Reopen Ticket</button></section>}
 {ticket.status==='CLOSED'&&!ticket.feedback?.rating&&<section className="panel"><h2>Feedback</h2><label>Rating<select value={rating} onChange={e=>setRating(Number(e.target.value))}><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="5">5</option></select></label><textarea value={feedback} onChange={e=>setFeedback(e.target.value)} placeholder="Optional feedback"/><button className="button button-primary" onClick={submitFeedback}>Submit Feedback</button></section>}
 </DashboardLayout>;
};
export default TicketDetails;
