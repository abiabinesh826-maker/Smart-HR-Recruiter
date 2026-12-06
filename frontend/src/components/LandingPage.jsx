import React, { useState } from 'react';
import { useNavigate } from '../router';
import { IconAiMaskLogo, IconSparkles, IconArrowRight } from './icons';
import { authService } from '../utils/authService';

// Static list of open roles shown on the landing page
const OPEN_VACANCIES = [
  { title: 'Frontend Developer', location: 'Chennai' },
  { title: 'Backend Developer', location: 'Remote' },
  { title: 'Full Stack Developer', location: 'Chennai' },
  { title: 'UI/UX Designer', location: 'Coimbatore' },
  { title: 'HR Executive', location: 'Madurai' },
  { title: 'Data Analyst', location: 'Remote' }
];

export default function LandingPage() {
  const navigate = useNavigate();
  const adminUser = authService.getCurrentUser('admin');
  const candidateUser = authService.getCurrentUser('user');
  const user = candidateUser || adminUser;
  const isAuth = Boolean(
    (candidateUser && authService.getToken('user')) ||
    (adminUser && authService.getToken('admin'))
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleGetStarted = () => navigate('/login');
  const handleLogin = () => navigate('/login');
  const handleDashboard = () => {
    if (user?.role === 'admin') navigate('/admin/dashboard');
    else navigate('/user/dashboard');
  };

  return (
    <div className="landing-root">
    
      <header className="landing-header">
        <div className="landing-nav-inner">
      
          <div className="landing-brand" onClick={() => navigate('/')}>
            <IconAiMaskLogo size={38} />
            <span className="landing-brand-text">SMART HR</span>
          </div>

          
          <nav className={`landing-nav-links ${mobileOpen ? 'open' : ''}`}>
            <a href="#features" className="lnav-link" onClick={() => setMobileOpen(false)}>Features</a>
            <a href="#how" className="lnav-link" onClick={() => setMobileOpen(false)}>How It Works</a>
            <a href="#pricing" className="lnav-link" onClick={() => setMobileOpen(false)}>Pricing</a>
          </nav>

         
          <div className="landing-nav-cta">
            {isAuth ? (
              <button className="btn-landing-dashboard" onClick={handleDashboard}>
                Go to Dashboard →
              </button>
            ) : (
              <>
                <button className="btn-landing-login" onClick={handleLogin}>Login</button>
                
              </>
            )}
            <button className="landing-hamburger" onClick={() => setMobileOpen(!mobileOpen)}>
              <span/><span/><span/>
            </button>
          </div>
        </div>
      </header>

     
      <main className="landing-main">
        <section className="landing-hero" id="features">
          <div className="hero-card-container">
           
            <div className="hero-text-side">
              <div className="hero-badge">
                <span className="hero-badge-dot"/>
                AI HIRING PLATFORM
              </div>
              <h1 className="hero-headline">
                Smarter Hiring<br/>
                <span className="hero-headline-gradient">with AI Agents</span>
              </h1>
              <p className="hero-subtext">
                Upload resumes and job descriptions,<br/>
                Let AI analyze, rank and generate interview<br/>
                questions in minutes.
              </p>
              <div className="hero-actions">
                <button className="btn-hero-primary" onClick={handleGetStarted}>
                  GET STARTED
                </button>
                
              </div>
            </div>

            
            <div className="hero-illustration-side">
              <div className="hero-phone-mockup">
                <div className="phone-frame">
                  <div className="phone-screen">
                    <div className="phone-candidate-card">
                      <div className="cand-avatar cand-a1">A</div>
                      <div className="cand-info"><div className="cand-name-bar"/><div className="cand-role-bar"/></div>
                    </div>
                    <div className="phone-candidate-card">
                      <div className="cand-avatar cand-a2">s</div>
                      <div className="cand-info"><div className="cand-name-bar"/><div className="cand-role-bar short"/></div>
                    </div>
                    <div className="phone-candidate-card active">
                      <div className="cand-avatar cand-a3">M</div>
                      <div className="cand-info"><div className="cand-name-bar"/><div className="cand-role-bar"/></div>
                      <div className="match-pill">94%</div>
                    </div>
                  </div>
                </div>
               
                <div className="magnifier-figure">
                  <div className="magnifier-glass"/>
                </div>
              </div>
            </div>

          </div>
        </section>

       
        <section className="features-row" id="how">
          {[
            { title: 'Resume Analysis', desc: 'extract key skills & experience' },
            { title: 'Smart Screening', desc: 'match with job description' },
            { title: 'Ranking', desc: 'Get the best candidates' },
            { title: 'Interview Questions', desc: 'AI generator & role-take-based' },
          ].map((f, i) => (
            <div className="feature-col" key={i}>
              {i > 0 && <div className="feature-divider"/>}
              <div className="feature-col-inner">
                <span className="feature-title">{f.title}</span>
                <span className="feature-desc">{f.desc}</span>
              </div>
            </div>
          ))}
        </section>

        
        <section className="landing-section" id="pricing">
          <div className="how-vacancies-grid">
            <div>
              <h2 className="section-heading">How SmartHR Works</h2>
              <div className="steps-row">
                {[
                  { n: '01', t: 'Upload Resume', d: 'Upload candidate resumes in PDF, Word, or plain text formats.' },
                  { n: '02', t: 'AI Analysis', d: 'Our AI engine extracts skills, experience, and matches against your job requirements.' },
                  { n: '03', t: 'Role Verification', d: 'Token-based JWT authentication routes each user to their correct panel.' },
                  { n: '04', t: 'Take Action', d: 'Rank candidates, generate interview kits, and send outreach emails — all in one place.' },
                ].map((s, i) => (
                  <div className="step-card" key={i}>
                    <span className="step-number">{s.n}</span>
                    <h3 className="step-title">{s.t}</h3>
                    <p className="step-desc">{s.d}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Open Vacancies card next to How It Works */}
            <aside className="vacancies-card">
              <h3 className="vacancies-title">Open Vacancies</h3>
              <div className="vacancies-list">
                {OPEN_VACANCIES.map((job) => (
                  <div className="vacancy-row" key={job.title}>
                    <span className="vacancy-job-title">{job.title}</span>
                    <span className="vacancy-location">{job.location}</span>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </section>

        
        <section className="cta-banner">
          <h2 className="cta-heading">Ready to hire smarter?</h2>
          <p className="cta-sub">Join thousands of recruiters using AI to find the perfect candidate.</p>
          <div className="cta-buttons">
            <button className="btn-hero-primary" onClick={handleGetStarted}>
              Get Started Free <IconArrowRight size={16}/>
            </button>
            <button className="btn-hero-outline" onClick={handleLogin}>
              Login to Dashboard
            </button>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-brand footer-brand">
          <IconAiMaskLogo size={28}/>
          <span>SMART HR</span>
        </div>
        <span className="footer-copy">© 2026 SmartHR Recruiter. AI-Powered Talent Platform.</span>
        <div className="footer-links">
          <a href="#features">Features</a>
          <a href="#how">How It Works</a>
          <span onClick={handleLogin} style={{cursor:'pointer'}}>Login</span>
        </div>
      </footer>
    </div>
  );
}
