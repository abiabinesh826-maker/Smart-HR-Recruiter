import React, { useState } from 'react';
import { useNavigate } from '../router';
import { authService } from '../utils/authService';
import { IconEye, IconEyeOff } from './icons';

export default function LoginPage({ adminMode = false }) {
  const navigate = useNavigate();
  const [email, setEmail]     = useState('');
  const [password, setPw]     = useState('');
  const [showPw, setShowPw]   = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!email.trim() || !password) { setError('Please enter email and password.'); return; }
    setLoading(true);
    try {
      const expectedRole = adminMode ? 'admin' : 'user';
      const res = await authService.login(email, password, remember, expectedRole);
      setSuccess(`Authenticating... Welcome, ${res.user.name}!`);
      setTimeout(() => navigate(adminMode ? '/admin/dashboard' : '/user/dashboard'), 500);
    } catch (err) {
      setError(err.message || 'Login failed. Please check credentials.');
    } finally { setLoading(false); }
  };

  // Fill demo email and password
  const fillDemo = (role) => {
    if (role === 'admin') { setEmail('admin@smarthr.io'); setPw('admin123'); }
    else { setEmail('user@smarthr.io'); setPw('user123'); }
    setError('');
  };

  return (
    <div className="auth-card-wrapper">
      <div className="auth-glass-card">
        {/* Small brand label at top of card */}
        <div className="auth-card-brand">SMART HR</div>

        <div className="auth-card-header">
          <h1 className="auth-card-title">{adminMode ? 'Recruiter Login' : 'Login'}</h1>
          <p className="auth-card-sub">Enter your details to log in to your account</p>
        </div>

        {error   && <div className="auth-alert error">{error}</div>}
        {success && <div className="auth-alert success">{success}</div>}

        <form onSubmit={handleLogin} className="auth-form">
          <div className="auth-field">
            <label className="auth-label">Email</label>
            <input
              type="email"
              required
              className="auth-input-pill"
              placeholder="Enter your email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>

         
          <div className="auth-field">
            <label className="auth-label">Password</label>
            <div className="auth-input-wrap">
              <input
                type={showPw ? 'text' : 'password'}
                required
                className="auth-input-pill"
                placeholder="Enter your password"
                value={password}
                onChange={e => setPw(e.target.value)}
                autoComplete="current-password"
              />
              <button type="button" className="auth-pw-toggle" onClick={() => setShowPw(!showPw)}>
                {showPw ? <IconEyeOff size={17}/> : <IconEye size={17}/>}
              </button>
            </div>
          </div>

          
          <div className="auth-row-opts">
            <label className="auth-remember">
              <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)}/>
              <span>Remember Me</span>
            </label>
            <span className="auth-forgot-link" onClick={() => navigate('/forgot-password')}>
              Forgot Password?
            </span>
          </div>

          
          <div className="auth-login-actions">
            <button type="submit" className="auth-btn-blue-pill" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </button>
            <button type="button" className="auth-btn-cancel" onClick={() => navigate('/')}>
              Cancel
            </button>
          </div>

          {!adminMode && (
            <div className="auth-bottom-link" style={{marginTop:0}}>
              <span className="auth-link-muted">Don't have an account? </span>
              <span className="auth-link-accent" onClick={() => navigate('/signup')}>
                Sign Up
              </span>
            </div>
          )}
        </form>

        {/* Quick demo bar
        <div className="auth-demo-bar">
          <span className="auth-demo-label">Quick Demo Login</span>
          <div className="auth-demo-btns">
            {adminMode ? (
              <button type="button" className="auth-demo-pill admin" onClick={() => fillDemo('admin')}>
                Admin
              </button>
            ) : (
              <button type="button" className="auth-demo-pill user" onClick={() => fillDemo('user')}>
                Candidate
              </button>
            )}
          </div>
        </div> */}
      </div>
    </div>
  );
}
