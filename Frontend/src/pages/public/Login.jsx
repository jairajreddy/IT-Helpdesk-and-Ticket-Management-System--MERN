import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Login = () => {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventEvent?.();
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(form);
      if (user.role === 'EMPLOYEE') navigate('/employee/dashboard');
      if (user.role === 'TECHNICIAN') navigate(user.mustChangePassword ? '/technician/profile' : '/technician/dashboard');
      if (user.role === 'ADMIN') navigate('/admin/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to log in');
    } finally { setLoading(false); }
  };

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <h1>Sign in</h1>
        {error && <div className="alert alert-error">{error}</div>}
        <label>Email address<input type="email" value={form.email} onChange={(e) => setForm({...form,email:e.target.value})} required/></label>
        <label>Password
          <div className="password-row"><input type={showPassword?'text':'password'} value={form.password} onChange={(e)=>setForm({...form,password:e.target.value})} required/><button type="button" onClick={()=>setShowPassword(!showPassword)}>{showPassword?'Hide':'Show'}</button></div>
        </label>
        <p className="form-hint">Sign in with your registered email and password. Administrator access uses a predefined local account; admin registration is unavailable.</p>
        <button className="button button-primary" disabled={loading}>{loading?'Signing in...':'Login'}</button>
      </form>
    </main>
  );
};

export default Login;
