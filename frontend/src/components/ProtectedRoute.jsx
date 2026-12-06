import React, { useEffect, useState } from 'react';
import { useNavigate } from '../router';
import { authService } from '../utils/authService';

export default function ProtectedRoute({ children, allowedRole }) {
  const navigate = useNavigate();
  const [status, setStatus] = useState('checking');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function verifyAccess() {
      const loginPath = allowedRole === 'admin' ? '/admin/login' : '/login';
      try {
        const session = await authService.verifySession(allowedRole);
        if (!active) return;
        if (!session.valid) {
          navigate(loginPath, { replace: true });
          return;
        }

        const hasAccess = !allowedRole ||
          (allowedRole === 'admin'
            ? session.role === 'admin' || session.role === 'recruiter'
            : allowedRole === 'user'
              ? session.role === 'user' || session.role === 'candidate'
              : session.role === allowedRole);

        if (!hasAccess) {
          navigate(loginPath, { replace: true });
          return;
        }
        setStatus('ready');
      } catch (verificationError) {
        if (active) {
          setError(verificationError.message || 'Unable to verify your session.');
          setStatus('error');
        }
      }
    }

    verifyAccess();
    return () => { active = false; };
  }, [allowedRole, navigate]);

  if (status === 'checking') {
    return <div className="auth-card-wrapper"><div className="auth-glass-card">Checking your access...</div></div>;
  }
  if (status === 'error') {
    return (
      <div className="auth-card-wrapper">
        <div className="auth-glass-card">
          <div className="auth-alert error" role="alert">{error}</div>
          <button className="auth-btn-blue-pill" onClick={() => navigate('/login')}>Back to Login</button>
        </div>
      </div>
    );
  }
  return status === 'ready' ? children : null;
}
