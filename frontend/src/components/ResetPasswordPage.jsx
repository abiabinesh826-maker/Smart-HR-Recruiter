import React, { useState } from 'react';
import { useNavigate } from '../router';
import { authService } from '../utils/authService';
import { IconEye, IconEyeOff } from './icons';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const token = new URLSearchParams(window.location.search).get('token') || '';
  const [password, setPw]   = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState('');
  const [done, setDone]     = useState(false);

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    if (!token) { setError('Reset link is invalid or has expired.'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    setLoading(true);
    try {
      await authService.resetPassword(token, password);
      setDone(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      setError(err.message || 'Reset failed.');
    } finally { setLoading(false); }
  };

  if (!token && !done) {
    return (
      <AuthLayout>
        <div className="auth-glass-card">
          <h2 className="auth-card-title">Reset Password</h2>
          <div className="auth-red-line" />
          <p className="auth-card-subtitle">Set a strong new password for your account</p>
          <div className="auth-alert error" style={{marginTop:'12px'}}>
            Reset link is missing or invalid. Please request a new password reset link.
          </div>
          <p className="auth-bottom-link" style={{marginTop:'20px'}}>
            <Link to="/forgot-password">Request a new reset link</Link>
          </p>
        </div>
      </AuthLayout>
    );
  }

  return (
    <div className="auth-card-wrapper">
      <div className="auth-glass-card">
        <div className="auth-card-header">
          <h1 className="auth-card-title">New Password</h1>
          <p className="auth-card-sub">Create a new secure password for your account</p>
        </div>
        {error && <div className="auth-alert error">{error}</div>}
        {done ? (
          <div className="auth-alert success" style={{textAlign:'center', padding:'20px'}}>
            ✅ Password updated! Redirecting to login...
          </div>
        ) : (
          <form onSubmit={handleReset} className="auth-form">
            <div className="auth-field">
              <label className="auth-label">New Password</label>
              <div className="auth-input-wrap">
                <input type={showPw ? 'text' : 'password'} required className="auth-input-pill"
                  placeholder="Min. 6 characters" value={password} onChange={e => setPw(e.target.value)}/>
                <button type="button" className="auth-pw-toggle" onClick={() => setShowPw(!showPw)}>
                  {showPw ? <IconEyeOff size={17}/> : <IconEye size={17}/>}
                </button>
              </div>
            </div>
            <div className="auth-field">
              <label className="auth-label">Confirm Password</label>
              <input type="password" required className="auth-input-pill"
                placeholder="Re-enter new password" value={confirm} onChange={e => setConfirm(e.target.value)}/>
            </div>
            <button type="submit" className="auth-btn-blue-pill" disabled={loading}>
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
