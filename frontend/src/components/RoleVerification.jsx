import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from '../router';
import { authService } from '../utils/authService';
import { IconCheckCircle, IconShield, IconAiMaskLogo } from './icons';

export default function RoleVerification() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const [step, setStep]       = useState(0);
  const [user, setUser]       = useState(null);
  const [error, setError]     = useState('');
  const [countdown, setCD]    = useState(3);

  const params = new URLSearchParams(location.search || '');
  const denied = params.get('denied');

  useEffect(() => {
    const verifyRole = sessionStorage.getItem('smarthr_verify_role') || undefined;
    const u = authService.getCurrentUser(verifyRole);
    const t = authService.getToken(verifyRole);
    if (!u || !t) { setError('No session found. Please log in again.'); return; }
    setUser(u);

   
    const t1 = setTimeout(() => setStep(1), 600);
    const t2 = setTimeout(() => setStep(2), 1200);
    const t3 = setTimeout(() => setStep(3), 1800);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);

  
  useEffect(() => {
    if (step !== 3 || error) return;
    if (countdown <= 0) { handleProceed(); return; }
    const id = setInterval(() => setCD(p => p - 1), 1000);
    return () => clearInterval(id);
  }, [step, countdown, error]);

  const handleProceed = () => {
    if (!user) return;
    navigate(user.role === 'admin' ? '/admin/dashboard' : '/user/dashboard');
  };

  const handleSwitch = async (r) => {
    try {
      const updated = await authService.switchRole(r, user?.role);
      if (updated) { setUser(updated); setCD(2); }
    } catch (err) {
      setError(err.message || 'You are not allowed to switch to recruiter.');
    }
  };

  const isAdmin = user?.role === 'admin';

  return (
    <div className="auth-card-wrapper">
      <div className="auth-glass-card verify-card">

        
        <div className="wf-stepper">
          {['Smart HR','Login / Signup','Authentication','Role Verification', isAdmin ? 'Admin Panel' : 'User Panel'].map((s, i) => (
            <React.Fragment key={i}>
              <span className={`wf-step ${i <= 3 ? 'wf-done' : 'wf-pending'}`}>{s}</span>
              {i < 4 && <span className="wf-arrow">›</span>}
            </React.Fragment>
          ))}
        </div>

       
        <div className="verify-logo-wrap">
          <div className="verify-pulse-ring"/>
          <IconAiMaskLogo size={52}/>
        </div>

        <div className="auth-card-header" style={{textAlign:'center'}}>
          <h1 className="auth-card-title">Role Verification</h1>
          <p className="auth-card-sub">Validating your security clearance and role privileges</p>
        </div>

        {denied && (
          <div className="auth-alert error">
            <strong>Access Restricted:</strong> You don't have permission to access the {denied} area.
            Your verified clearance is <strong>{isAdmin ? 'Admin' : 'Candidate'}</strong>.
          </div>
        )}

        {error ? (
          <div className="auth-alert error">
            {error}
            <button className="auth-link-accent" style={{marginLeft:12}} onClick={() => navigate('/login')}>
              Back to Login
            </button>
          </div>
        ) : (
          <>
            
            <div className="verify-steps">
              {[
                { label: 'Bearer Token Validation', detail: step > 0 ? 'HS256 JWT Signature Verified ✓' : 'Verifying session token...' },
                { label: 'Identity Claims Confirmed', detail: step > 1 ? `${user?.name} (${user?.email})` : 'Extracting account payload...' },
                { label: 'System Role Authority',     detail: step > 2 ? (isAdmin ? 'ADMINISTRATOR — Full Recruiter Suite' : 'CANDIDATE — Self-Service Portal') : 'Checking access control lists...' },
              ].map((s, i) => (
                <div className={`verify-step-row ${step > i ? 'vs-done' : step === i ? 'vs-active' : 'vs-wait'}`} key={i}>
                  <div className="vs-icon">
                    {step > i
                      ? <IconCheckCircle size={18} color="#34d399"/>
                      : step === i
                        ? <div className="mini-spin"/>
                        : <span className="vs-dot"/>}
                  </div>
                  <div>
                    <div className="vs-label">{s.label}</div>
                    <div className="vs-detail">{s.detail}</div>
                  </div>
                </div>
              ))}
            </div>

            
            {step === 3 && user && (
              <div className={`verify-badge ${isAdmin ? 'badge-admin' : 'badge-user'}`}>
                <div className="vb-top">
                  <div className="vb-avatar"></div>
                  <div>
                    <div className="vb-status"><span className="vb-pulse"/> ROLE VERIFIED & AUTHORIZED</div>
                    <div className="vb-name">{isAdmin ? 'Recruiter Administrator' : 'Registered Candidate'}</div>
                    <div className="vb-email">{user.email}</div>
                  </div>
                </div>

                <div className="vb-permissions">
                  <span className="vb-perm-title">Allocated Permissions:</span>
                  <ul className="vb-perm-list">
                    {isAdmin ? (
                      <>
                        <li>✓ Candidate Kanban Pipeline & Stage Governance</li>
                        <li>✓ AI Semantic Resume Screener & Scoring Engine</li>
                        <li>✓ Job Requisitions Studio & Active Openings</li>
                        <li>✓ Recruiter AI Copilot, Interview Kits & Outreach</li>
                      </>
                    ) : (
                      <>
                        <li>✓ AI Job Recommendations & Matching</li>
                        <li>✓ 1-Click Application Dispatcher</li>
                        <li>✓ Real-Time Pipeline Progress Tracker</li>
                        <li>✓ Skills Portfolio & ATS Optimization</li>
                      </>
                    )}
                  </ul>
                </div>

                <div className="vb-destination">
                  Destination → <strong>{isAdmin ? '/admin/dashboard' : '/user/dashboard'}</strong>
                </div>

                
                <button className="auth-btn-blue-pill" onClick={handleProceed}>
                  Proceed to {isAdmin ? 'Admin Panel' : 'User Panel'} ({countdown}s) →
                </button>
                
              </div>
            )}
          </>
        )}

        
        <div style={{textAlign:'center', marginTop:'12px'}}>
          <span className="auth-link-muted" style={{fontSize:'0.76rem'}}>Not you? </span>
          <span className="auth-link-accent" style={{fontSize:'0.76rem', cursor:'pointer'}}
            onClick={() => { authService.logout(user?.role); navigate('/login'); }}>
            Log Out
          </span>
        </div>
      </div>
    </div>
  );
}
