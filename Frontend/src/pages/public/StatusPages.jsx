import React from 'react';
import { Link } from 'react-router-dom';

export const Unauthorized = () => <main className="status-page"><h1>Unauthorized Access</h1><p>You do not have permission to view this page.</p><Link className="button button-primary" to="/">Return Home</Link></main>;
export const NotFound = () => <main className="status-page"><h1>404 – Page Not Found</h1><Link className="button button-primary" to="/">Return Home</Link></main>;
