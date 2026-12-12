import React,{useState} from 'react';
import api from '../../services/api';
import DashboardLayout from '../../components/DashboardLayout';

const categories=['Hardware Issues','Software Issues','Network and Internet','Account and Access','Email Issues','Operating System Issues','Printer and Scanner','Security Issues','Other'];
const devices=['Laptop','Desktop','Printer','Mobile Device','Network Device','Other'];
const systems=['Windows 10','Windows 11','macOS','Linux','Other','Not Applicable'];

const RaiseTicket=()=>{
 const [form,setForm]=useState({subject:'',category:'',description:'',priority:'MEDIUM',deviceType:'',operatingSystem:''});
 const [attachments,setAttachments]=useState([]);
 const [message,setMessage]=useState(''); const [error,setError]=useState('');
 const update=(key,value)=>setForm({...form,[key]:value});
 const submit=async(e)=>{e.preventDefault();setError('');setMessage('');
  const body=new FormData();Object.entries(form).forEach(([k,v])=>body.append(k,v));Array.from(attachments).slice(0,3).forEach(file=>body.append('attachments',file));
  try{const {data}=await api.post('/tickets',body,{headers:{'Content-Type':'multipart/form-data'}});setMessage(`Ticket submitted successfully: ${data.ticket.ticketId}`);setForm({subject:'',category:'',description:'',priority:'MEDIUM',deviceType:'',operatingSystem:''});setAttachments([]);}
  catch(err){setError(err.response?.data?.message||'Unable to submit ticket');}
 };
 return <DashboardLayout><h1>Raise Support Ticket</h1><form className="panel form" onSubmit={submit}>{message&&<div className="alert alert-success">{message}</div>} {error&&<div className="alert alert-error">{error}</div>}
 <label>Ticket subject<input value={form.subject} onChange={e=>update('subject',e.target.value)} minLength="5" maxLength="100" required/></label>
 <div className="form-grid"><label>Issue category<select value={form.category} onChange={e=>update('category',e.target.value)} required><option value="">Select category</option>{categories.map(x=> <option key={x}>{x}</option>)}</select></label>
 <label>Priority<select value={form.priority} onChange={e=>update('priority',e.target.value)}><option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>CRITICAL</option></select></label>
 <label>Device type<select value={form.deviceType} onChange={e=>update('deviceType',e.target.value)} required><option value="">Select device</option>{devices.map(x=> <option key={x}>{x}</option>)}</select></label>
 <label>Operating system<select value={form.operatingSystem} onChange={e=>update('operatingSystem',e.target.value)} required><option value="">Select system</option>{systems.map(x=> <option key={x}>{x}</option>)}</select></label></div>
 <label>Issue description<textarea value={form.description} onChange={e=>update('description',e.target.value)} minLength="20" maxLength="2000" required/></label>
 <label>Screenshot or attachment<input type="file" multiple accept=".jpg,.jpeg,.png,.pdf" onChange={e=>setAttachments(e.target.files)} /></label>
 <button className="button button-primary">Submit Ticket</button></form></DashboardLayout>;
};
export default RaiseTicket;
