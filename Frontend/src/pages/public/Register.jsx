import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const departments = ['Information Technology','Human Resources','Finance','Operations','Marketing','Administration','Other'];

const Register = () => {
  const [form,setForm] = useState({ fullName:'', employeeId:'', email:'', mobile:'', department:'', password:'', confirmPassword:'', termsAccepted:false });
  const [showPassword,setShowPassword] = useState(false);
  const [message,setMessage] = useState('');
  const [error,setError] = useState('');
  const navigate = useNavigate();

  const passwordChecks = [
    ['At least 8 characters', form.password.length >= 8],
    ['Uppercase letter',/[A-Z]/.test(form.password)],
    ['Lowercase letter',/[a-z]/.test(form.password)],
    ['Number',/\d/.test(form.password)],
    ['Special character',/[^A-Za-z0-9]/.test(form.password)]
  ];

  const submit = async (event) => {
    event.preventDefault(); setError(''); setMessage('');
    try {
      await api.post('/auth/register', form);
      setMessage('Registration successful. Redirecting to login...');
      setTimeout(()=>navigate('/login'),1200);
    } catch (err) { setError(err.response?.data?.message || 'Registration failed'); }
  };

  const update = (key,value) => setForm({...form,[key]:value});
  return (
    <main className="auth-page">
      <form className="auth-card wide" onSubmit={submit}>
        <h1>Employee Registration</h1>
        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        <div className="form-grid">
          <label>Full name<input value={form.fullName} onChange={(e)=>update('fullName',e.target.value)} required/></label>
          <label>Employee ID<input value={form.employeeId} onChange={(e)=>update('employeeId',e.target.value)} required/></label>
          <label>Email address<input type="email" value={form.email} onChange={(e)=>update('email',e.target.value)} required/></label>
          <label>Mobile number<input value={form.mobile} onChange={(e)=>update('mobile',e.target.value)} required/></label>
          <label>Department<select value={form.department} onChange={(e)=>update('department',e.target.value)} required><option value="">Select department</option>{departments.map((item)=><option key={item}>{item}</option>)}</select></label>
          <label>Password<div className="password-row"><input type={showPassword?'text':'password'} value={form.password} onChange={(e)=>update('password',e.target.value)} required/><button type="button" onClick={()=>setShowPassword(!showPassword)}>{showPassword?'Hide':'Show'}</button></div></label>
          <label>Confirm password<input type={showPassword?'text':'password'} value={form.confirmPassword} onChange={(e)=>update('confirmPassword',e.target.value)} required/></label>
        </div>
        <div className="password-checks">{passwordChecks.map(([label,valid])=><span className={valid?'valid':'invalid'} key={label}>{valid?'✓':'•'} {label}</span>)}</div>
        <label className="checkbox"><input type="checkbox" checked={form.termsAccepted} onChange={(e)=>update('termsAccepted',e.target.checked)} required/> I accept the terms and conditions</label>
        <button className="button button-primary">Create Employee Account</button>
      </form>
    </main>
  );
};
export default Register;
