import React, { useState } from 'react';
import { useNavigate } from '../router';
import { IconAiMaskLogo } from './icons';
import LandingModals from './LandingModals';

const authBgUrl = '/auth-bg.jpg';



export default function AuthLayout({ children }) {
  const navigate = useNavigate();
  const [modal, setModal] = useState(null);

  return (
    <div className="auth-root" style={{ backgroundImage: `url(${authBgUrl})` }}>
      <div className="auth-overlay"/>

      
      <header className="auth-topnav">
        <div className="auth-nav-inner">
          <div className="auth-nav-left">
            <div className="auth-logo-mark" onClick={() => navigate('/')} title="Home">
              <IconAiMaskLogo size={36}/>
            </div>
            <nav className="auth-nav-links">
              <button className="auth-nav-btn" onClick={() => navigate('/')}>Home</button>
              <button className="auth-nav-btn" onClick={() => setModal('Class')}>Class</button>
            </nav>
          </div>

          <div className="auth-nav-center">
            <span className="auth-brand-title" onClick={() => navigate('/')}>SMART HR</span>
          </div>

          <div className="auth-nav-right">
            <nav className="auth-nav-links">
              <button className="auth-nav-btn" onClick={() => setModal('Review')}>Review</button>
              <button className="auth-nav-btn" onClick={() => setModal('Contact')}>Contact Us</button>
            </nav>
          </div>
        </div>
      </header>

      
      <main className="auth-main">
        <div className="auth-content-wrap">
          {children}
        </div>
      </main>

      {modal && <LandingModals type={modal} onClose={() => setModal(null)}/>}
    </div>
  );
}
