import React from 'react';
import { useNavigate } from 'react-router-dom';

const Home = () => {
  const navigate = useNavigate();
  return (
    <main>
      <section className="hero">
        <div>
          <p className="eyebrow">Enterprise IT Support</p>
          <h1>Reliable IT Support, Simplified.</h1>
          <p>Raise issues, connect with qualified technicians, and track every resolution in one secure workspace.</p>
          <button className="button button-primary" onClick={() => navigate('/login')}>Raise a Support Ticket</button>
        </div>
        <div className="hero-panel">
          <span>24/7 ticket visibility</span>
          <strong>One organized support workflow</strong>
        </div>
      </section>
      <section className="section" id="about">
        <h2>Available IT Support</h2>
        <div className="feature-grid">
          <article><h3>Hardware Support</h3><p>Laptops, desktops, printers, and peripheral devices.</p></article>
          <article><h3>Software Support</h3><p>Applications, operating systems, updates, and access issues.</p></article>
          <article><h3>Network Support</h3><p>Connectivity, internet access, and network devices.</p></article>
          <article><h3>Security Support</h3><p>Account security, suspicious activity, and access concerns.</p></article>
        </div>
      </section>
      <section className="section" id="how-it-works">
        <h2>How It Works</h2>
        <div className="steps-grid">
          <article><span>1</span><h3>Raise a ticket</h3><p>Describe the issue and provide optional attachments.</p></article>
          <article><span>2</span><h3>Get assigned</h3><p>An administrator assigns an appropriate technician.</p></article>
          <article><span>3</span><h3>Track resolution</h3><p>Follow status updates, comments, and activity history.</p></article>
          <article><span>4</span><h3>Confirm and close</h3><p>Review the solution and confirm the ticket is resolved.</p></article>
        </div>
      </section>
    </main>
  );
};

export default Home;
