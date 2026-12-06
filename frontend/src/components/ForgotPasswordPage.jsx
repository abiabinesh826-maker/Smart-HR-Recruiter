import React, { useState } from 'react';
import { useNavigate } from '../router';
import { authService } from '../utils/authService';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail]   = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState('');
  const [sent, setSent]     = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) { setError('Please enter your email address.'); return; }
    setLoading(true);
    try {
      await authService.forgotPassword(email);
      setSent(true);
    } catch (err) {
      setError(err.message || 'Unable to process request.');
    } finally { setLoading(false); }
  };

  return (
    <div className="auth-card-wrapper">
      <div className="auth-glass-card">
        <div className="auth-card-header">
          <h1 className="auth-card-title">Forgot Password</h1>
          <p className="auth-card-sub">Enter your email to receive a reset link</p>
        </div>

        {error && <div className="auth-alert error">{error}</div>}

        {sent ? (
          <div className="auth-alert success" style={{textAlign:'center', padding: '24px 16px'}}>
            <div style={{fontSize:'2rem', marginBottom:'8px'}}>📧</div>
            <strong>Reset link sent!</strong>
            <p style={{marginTop:'6px', fontSize:'0.82rem', opacity:0.8}}>
              Check your inbox for password reset instructions.
            </p>
            <button className="auth-btn-blue-pill" style={{marginTop:'16px'}}
              onClick={() => navigate('/reset-password')}>
              Enter New Password
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="auth-field">
              <label className="auth-label">Email Address</label>
              <input type="email" required className="auth-input-pill" placeholder="Your registered email"
                value={email} onChange={e => setEmail(e.target.value)} autoComplete="email"/>
            </div>
            <button type="submit" className="auth-btn-blue-pill" disabled={loading}>
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
            <div className="auth-bottom-link">
              <span className="auth-link-muted">Remember password? </span>
              <span className="auth-link-accent" onClick={() => navigate('/login')}>Log In</span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
