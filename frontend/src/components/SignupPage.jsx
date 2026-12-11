import React, { useState } from 'react';
import { useNavigate } from '../router';
import { authService } from '../utils/authService';
import { IconEye, IconEyeOff } from './icons';

export default function SignupPage() {
  const navigate = useNavigate();
  const [name, setName]       = useState('');
  const [email, setEmail]     = useState('');
  const [password, setPw]     = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw]   = useState(false);
  const [showCPw, setShowCPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState('');

  const handleSignup = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!name.trim() || !email.trim() || !password) { setError('Please fill all required fields.'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    setLoading(true);
    try {
      const res = await authService.signup(name, email, password);
      setSuccess(`Account created! Verifying role for ${res.user.name}...`);
      setTimeout(() => navigate('/verify-role'), 500);
    } catch (err) {
      setError(err.message || 'Signup failed. Please try again.');
    } finally { setLoading(false); }
  };

  return (
    <div className="auth-card-wrapper">
      <div className="auth-glass-card">
        {/* Small brand label at top of card */}
        <div className="auth-card-brand">SMART HR</div>

        <div className="auth-card-header">
          <h1 className="auth-card-title">Create Account</h1>
          <p className="auth-card-sub">Enter your details to create your account</p>
        </div>

        {error   && <div className="auth-alert error">{error}</div>}
        {success && <div className="auth-alert success">{success}</div>}

        <form onSubmit={handleSignup} className="auth-form">
          <div className="auth-field">
            <label className="auth-label">Name</label>
            <input
              type="text"
              required
              className="auth-input-pill"
              placeholder="Your full name"
              value={name}
              onChange={e => setName(e.target.value)}
              autoComplete="name"
            />
          </div>

          <div className="auth-field">
            <label className="auth-label">Email</label>
            <input
              type="email"
              required
              className="auth-input-pill"
              placeholder="Your email address"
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
                placeholder="Min. 6 characters"
                value={password}
                onChange={e => setPw(e.target.value)}
                autoComplete="new-password"
              />
              <button type="button" className="auth-pw-toggle" onClick={() => setShowPw(!showPw)}>
                {showPw ? <IconEyeOff size={17}/> : <IconEye size={17}/>}
              </button>
            </div>
          </div>

          <div className="auth-field">
            <label className="auth-label">Confirm Password</label>
            <div className="auth-input-wrap">
              <input
                type={showCPw ? 'text' : 'password'}
                required
                className="auth-input-pill"
                placeholder="Re-enter password"
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                autoComplete="new-password"
              />
              <button type="button" className="auth-pw-toggle" onClick={() => setShowCPw(!showCPw)}>
                {showCPw ? <IconEyeOff size={17}/> : <IconEye size={17}/>}
              </button>
            </div>
          </div>

          <div className="auth-login-actions">
            <button type="submit" className="auth-btn-blue-pill" disabled={loading}>
              {loading ? 'Creating Account...' : 'Sign Up'}
            </button>
            <button type="button" className="auth-btn-cancel" onClick={() => navigate('/')}>
              Cancel
            </button>
          </div>

          <div className="auth-bottom-link">
            <span className="auth-link-muted">Already Registered? </span>
            <span className="auth-link-accent" onClick={() => navigate('/login')}>
              Login
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
