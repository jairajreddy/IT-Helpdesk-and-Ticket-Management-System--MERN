import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = async () => { await logout(); navigate('/login'); };
  return (
    <nav className="navbar">
      <Link className="brand" to="/"><span className="brand-mark">IT</span> Helpdesk</Link>
      <div className="nav-links">
        {!user ? (
          <>
            <Link to="/">Home</Link><Link to="/about">About</Link>
            <Link to="/login">Login</Link>
            <Link className="button button-secondary" to="/register">Register</Link>
          </>
        ) : (
          <>
            <span>{user.fullName}</span>
            <button className="button button-secondary" onClick={handleLogout}>Logout</button>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
