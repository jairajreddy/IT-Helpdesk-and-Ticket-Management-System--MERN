/* eslint-disable react-hooks/exhaustive-deps */
import React,{useEffect,useState} from 'react';
import {useParams} from 'react-router-dom';
import api from '../../services/api';
import DashboardLayout from '../../components/DashboardLayout';
import TicketTimeline from '../../components/TicketTimeline';
import StatusBadge from '../../components/StatusBadge';
import PriorityBadge from '../../components/PriorityBadge';

const TechnicianTicketDetails=()=>{
 const {id}=useParams(); const [ticket,setTicket]=useState(null);const [history,setHistory]=useState([]);const [comments,setComments]=useState([]);const [note,setNote]=useState('');const [publicMessage,setPublicMessage]=useState('');const [resolution,setResolution]=useState({rootCause:'',troubleshootingSteps:'',finalSolution:''});const [resolutionFiles,setResolutionFiles]=useState([]);const [message,setMessage]=useState('');
 const load=async()=>{const [{data:t},{data:h},{data:c}]=await Promise.all([api.get(`/tickets/${id}`),api.get(`/tickets/${id}/history`),api.get(`/tickets/${id}/comments`)]);setTicket(t.ticket);setHistory(h.history);setComments(c.comments)};
 useEffect(()=>{load()},[id]);
 const act=async(path,payload)=>{try{await api.patch(path,payload);setMessage('Ticket updated');load()}catch(e){setMessage(e.response?.data?.message||'Unable to update ticket')}};
 const addPublic=async(e)=>{e.preventDefault();await api.post(`/tickets/${id}/comments`,{message:publicMessage,visibility:'PUBLIC'});setPublicMessage('');load()};
 const addInternal=async(e)=>{e.preventDefault();await api.post(`/technician/tickets/${id}/notes`,{message:note});setNote('');load()};
 const resolve=async(e)=>{e.preventDefault();try{const body=new FormData();Object.entries(resolution).forEach(([key,value])=>body.append(key,value));Array.from(resolutionFiles).slice(0,3).forEach(file=>body.append('attachments',file));await api.post(`/technician/tickets/${id}/resolve`,body,{headers:{'Content-Type':'multipart/form-data'}});setMessage('Ticket resolved');load()}catch(e){setMessage(e.response?.data?.message||'Unable to resolve ticket')}};
 if(!ticket)return <DashboardLayout><p className="loading">Loading ticket...</p></DashboardLayout>;
 return <DashboardLayout><div className="title-row"><div><p>{ticket.ticketId}</p><h1>{ticket.subject}</h1></div><div><PriorityBadge priority={ticket.priority}/><StatusBadge status={ticket.status}/></div></div>{message&&<div className="alert">{message}</div>}
 <div className="detail-grid"><section className="panel"><h2>Employee Information</h2><dl><dt>Employee</dt><dd>{ticket.employeeId.fullName}</dd><dt>Employee ID</dt><dd>{ticket.employeeId.employeeId}</dd><dt>Department</dt><dd>{ticket.employeeId.department}</dd><dt>Email</dt><dd>{ticket.employeeId.email}</dd><dt>Mobile</dt><dd>{ticket.employeeId.mobile}</dd></dl><h3>Issue</h3><p>{ticket.description}</p></section><section className="panel"><h2>Activity</h2><TicketTimeline history={history}/></section></div>
 <div className="detail-grid"><section className="panel"><h2>Status Management</h2>{ticket.status==='ASSIGNED'&&<button className="button button-primary" onClick={()=>act(`/technician/tickets/${id}/status`,{status:'IN_PROGRESS'})}>Start Working</button>} {ticket.status==='IN_PROGRESS'&&<><button className="button button-secondary" onClick={()=>act(`/technician/tickets/${id}/status`,{status:'WAITING_FOR_USER',reason:'Additional employee information requested'})}>Request Employee Response</button><button className="button button-primary" onClick={()=>document.getElementById('resolution-form')?.scrollIntoView()}>Resolve Ticket</button></>} {ticket.status==='WAITING_FOR_USER'&&<button className="button button-primary" onClick={()=>act(`/technician/tickets/${id}/status`,{status:'IN_PROGRESS'})}>Resume Work</button>} {ticket.status==='REOPENED'&&<button className="button button-primary" onClick={()=>act(`/technician/tickets/${id}/status`,{status:'IN_PROGRESS'})}>Start Reopened Ticket</button>}</section>
 <section className="panel"><h2>Public Comments</h2>{comments.filter(c=>c.visibility==='PUBLIC').map(c=><article className="comment" key={c._id}><strong>{c.authorRole}</strong><p>{c.message}</p></article>)}<form className="form" onSubmit={addPublic}><textarea value={publicMessage} onChange={e=>setPublicMessage(e.target.value)} required/><button className="button button-primary">Add Public Comment</button></form></section></div>
 <section className="panel"><h2>Internal Notes</h2><form className="form" onSubmit={addInternal}><textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Private troubleshooting note" required/><button className="button button-secondary">Add Internal Note</button></form></section>
 <form className="panel form" id="resolution-form" onSubmit={resolve}>
  <h2>Resolve Ticket</h2>
  <label>Root cause<textarea value={resolution.rootCause} onChange={e=>setResolution({...resolution,rootCause:e.target.value})} required/></label>
  <label>Troubleshooting steps<textarea value={resolution.troubleshootingSteps} onChange={e=>setResolution({...resolution,troubleshootingSteps:e.target.value})}/></label>
  <label>Final solution<textarea value={resolution.finalSolution} minLength="20" onChange={e=>setResolution({...resolution,finalSolution:e.target.value})} required/></label>
  <label>Optional resolution attachments<input type="file" multiple accept=".jpg,.jpeg,.png,.pdf" onChange={e=>setResolutionFiles(e.target.files)}/></label>
  <button className="button button-primary">Submit Resolution</button>
 </form>
 </DashboardLayout>;
};
export default TechnicianTicketDetails;
