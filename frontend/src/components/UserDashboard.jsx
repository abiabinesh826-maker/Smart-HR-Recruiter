import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from '../router';
import { authService } from '../utils/authService';
import { api } from '../utils/api';
import CandidateProfile from './CandidateProfile';
import {
  IconAiMaskLogo, IconBriefcase, IconCheckCircle, IconClock,
  IconLogOut, IconPlus
} from './icons';

const CANDIDATE_NAV = [
  { path: '/user/dashboard', label: 'Dashboard' },
  { path: '/user/profile', label: 'My Profile' },
  { path: '/user/jobs', label: 'Available Jobs' },
  { path: '/user/applications', label: 'My Applications' },
  { path: '/user/notifications', label: 'Notifications' },
  { path: '/user/settings', label: 'Account Settings' }
];

export default function UserDashboard({ jobs }) {
  const navigate = useNavigate();
  const location = useLocation();
  const currentUser = authService.getCurrentUser('user');
  const isRecruiterPreview = ['admin', 'recruiter'].includes(
    String(currentUser?.dbRole || currentUser?.role || '').toLowerCase()
  );
  const [applications, setApplications] = useState([]);
  const [applicationsLoading, setApplicationsLoading] = useState(true);
  const [applyingJobId, setApplyingJobId] = useState('');
  const [switchingBack, setSwitchingBack] = useState(false);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    let active = true;
    api.applications.getMy()
      .then(items => {
        if (active) setApplications(items);
      })
      .catch(loadError => {
        if (active) setError(loadError.message || 'Unable to load your applications.');
      })
      .finally(() => {
        if (active) setApplicationsLoading(false);
      });
    return () => { active = false; };
  }, []);

  const activeJobs = useMemo(
    () => jobs.filter(job => String(job.status).toLowerCase() === 'active'),
    [jobs]
  );
  const appliedJobIds = new Set(applications.map(application => application.jobId));
  const availableJobs = activeJobs.filter(job => !appliedJobIds.has(job.id));
  const section = CANDIDATE_NAV.find(item => item.path === location.pathname)?.path || '/user/dashboard';
  const notifications = applications.filter(application => application.status !== 'Application Submitted');

  const handleApply = async (jobId) => {
    setError('');
    setApplyingJobId(jobId);
    try {
      const result = await api.applications.apply(jobId);
      setApplications(previous => [result.application, ...previous]);
      navigate('/user/applications');
    } catch (applyError) {
      setError(applyError.message || 'Unable to submit your application.');
    } finally {
      setApplyingJobId('');
    }
  };

  const handleLogout = () => {
    authService.logout('user');
    navigate('/');
  };

  const handleBackToRecruiter = async () => {
    setError('');
    setSwitchingBack(true);
    try {
      await authService.switchRole('admin', 'user');
      navigate('/admin/dashboard');
    } catch (switchErr) {
      setError(switchErr.message || 'Unable to switch back to Recruiter Portal.');
    } finally {
      setSwitchingBack(false);
    }
  };

  const renderJob = (job) => (
    <article className="user-job-card" key={job.id}>
      <div className="user-job-header">
        <div>
          <div className="user-job-title">{job.title}</div>
          <div className="user-job-sub">{job.department} · {job.location}</div>
        </div>
        {job.salaryRange && <span className="job-salary-pill">{job.salaryRange}</span>}
      </div>
      {job.skillsRequired?.length > 0 && (
        <div className="user-job-skills">
          {job.skillsRequired.map(skill => <span className="skill-chip-small" key={skill}>{skill}</span>)}
        </div>
      )}
      <div className="user-job-footer">
        <span className="exp-hint">{job.experience || 'Experience varies'}</span>
        <button
          className="btn-quick-apply"
          disabled={isRecruiterPreview || applyingJobId === job.id}
          title={isRecruiterPreview ? 'Not available in preview mode' : ''}
          onClick={() => handleApply(job.id)}
        >
          <IconPlus size={14} /> {applyingJobId === job.id ? 'Applying...' : 'Apply'}
        </button>
      </div>
    </article>
  );

  const renderApplications = (items) => {
    if (applicationsLoading) return <p className="applied-sub">Loading applications...</p>;
    if (!items.length) return <p className="applied-sub">No applications to show yet.</p>;
    return (
      <div className="applied-list">
        {items.map(application => {
          const job = jobs.find(item => item.id === application.jobId);
          return (
            <article className="applied-card" key={application.id}>
              <div className="applied-top">
                <div>
                  <div className="applied-title">{job?.title || 'Job application'}</div>
                  <div className="applied-sub">
                    {job ? `${job.department} · ${job.location}` : `Applied ${application.appliedDate || ''}`}
                  </div>
                </div>
                <span className="badge-match-score">{application.status}</span>
              </div>
              <div className="applied-status-bar">
                <span className="status-indicator"><span className="pulse-dot" /> {application.status}</span>
                {application.status === 'Interview Scheduled'
                  ? <span className="next-step-hint">Interview details will be shared by your recruiter.</span>
                  : <span className="next-step-hint"><IconClock size={14} /> Status updates appear here.</span>}
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  return (
    <div className="candidate-app-root">
      {isRecruiterPreview && (
        <div className="preview-mode-banner" role="status">
          <span>Preview mode: you are viewing the candidate portal as a recruiter.</span>
          <button
            type="button"
            className="btn-preview-back"
            disabled={switchingBack}
            onClick={handleBackToRecruiter}
          >
            {switchingBack ? 'Switching...' : 'Back to Recruiter Portal'}
          </button>
        </div>
      )}
      <header className="user-dash-header">
        <div className="user-brand-logo">
          <IconAiMaskLogo size={36} />
          <span className="brand-text">SMART HR <span className="portal-tag">CANDIDATE PORTAL</span></span>
        </div>
        <div className="user-header-right">
          <div className="user-menu-wrap" ref={menuRef}>
            <button
              type="button"
              className="user-avatar-circle"
              aria-label={`${currentUser?.name || 'Candidate'} menu`}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              onClick={() => setMenuOpen(prev => !prev)}
            >
              {currentUser?.avatar || currentUser?.name?.charAt(0) || 'U'}
            </button>
            {menuOpen && (
              <div className="user-dropdown-menu" role="menu">
                <div className="user-dropdown-header">
                  <div className="user-dropdown-name">{currentUser?.name || 'Candidate'}</div>
                  <div className="user-dropdown-email">{currentUser?.email || ''}</div>
                </div>
                <button
                  type="button"
                  className="user-dropdown-item"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate('/user/profile');
                  }}
                >
                  My Profile
                </button>
                <button
                  type="button"
                  className="user-dropdown-item"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate('/user/settings');
                  }}
                >
                  Account Settings
                </button>
                <button
                  type="button"
                  className="user-dropdown-logout"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    handleLogout();
                  }}
                >
                  <IconLogOut size={14} /> Log out
                </button>
              </div>
            )}
          </div>
          <span className="candidate-account-name">{currentUser?.name || 'Candidate'}</span>
          <button className="btn-portal-logout" onClick={handleLogout}>
            <IconLogOut size={15} /> Log out
          </button>
        </div>
      </header>

      <div className="candidate-layout">
        <aside className="candidate-sidebar">
          <span className="candidate-sidebar-title">CANDIDATE MENU</span>
          <nav aria-label="Candidate navigation">
            {CANDIDATE_NAV.map(item => (
              <button
                key={item.path}
                className={section === item.path ? 'candidate-nav-item active' : 'candidate-nav-item'}
                onClick={() => navigate(item.path)}
              >
                {item.label}
                {item.path === '/user/notifications' && notifications.length > 0 && (
                  <span className="candidate-notification-count">{notifications.length}</span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        <main className="candidate-content">
          {error && <div className="auth-alert error" role="alert">{error}</div>}

          {section === '/user/profile' && <CandidateProfile />}

          {section === '/user/settings' && (
            <section className="candidate-panel">
              <div className="candidate-panel-heading">
                <div>
                  <h1>Account Settings</h1>
                  <p>Manage your Smart HR candidate account.</p>
                </div>
              </div>
              <div className="candidate-account-details">
                <strong>{currentUser?.name}</strong>
                <span>{currentUser?.email}</span>
                <span>
                  Account type: {isRecruiterPreview ? 'Recruiter (previewing candidate view)' : 'Candidate'}
                </span>
              </div>
              <button className="btn-portal-logout" onClick={handleLogout}>
                <IconLogOut size={15} /> Log out
              </button>
            </section>
          )}

          {section === '/user/notifications' && (
            <section className="candidate-panel">
              <div className="candidate-panel-heading">
                <div>
                  <h1>Notifications</h1>
                  <p>Updates to your applications appear here.</p>
                </div>
              </div>
              {renderApplications(notifications)}
            </section>
          )}

          {section === '/user/applications' && (
            <section className="candidate-panel">
              <div className="candidate-panel-heading">
                <div>
                  <h1>My Applications</h1>
                  <p>Review application status and interview updates.</p>
                </div>
              </div>
              {renderApplications(applications)}
            </section>
          )}

          {section === '/user/jobs' && (
            <section className="candidate-panel">
              <div className="candidate-panel-heading">
                <div>
                  <h1>Available Jobs</h1>
                  <p>Browse open roles and apply using your candidate profile.</p>
                </div>
              </div>
              {availableJobs.length
                ? <div className="user-jobs-list">{availableJobs.map(renderJob)}</div>
                : <p className="applied-sub">There are no new active positions right now.</p>}
            </section>
          )}

          {section === '/user/dashboard' && (
            <>
              <section className="user-hero-card">
                <div className="hero-pill">Candidate dashboard</div>
                <div className="user-hero-text">
                  <h1>Welcome{currentUser?.name ? `, ${currentUser.name}` : ''}</h1>
                  <p>Track applications, manage your profile, and discover open roles.</p>
                </div>
              </section>

              <section className="user-kpi-row" aria-label="Application summary">
                <div className="user-kpi-card">
                  <IconBriefcase size={24} />
                  <div><div className="kpi-label">Open positions</div><div className="kpi-num">{activeJobs.length}</div></div>
                </div>
                <div className="user-kpi-card">
                  <IconCheckCircle size={24} />
                  <div><div className="kpi-label">Applications submitted</div><div className="kpi-num">{applications.length}</div></div>
                </div>
                <div className="user-kpi-card">
                  <IconClock size={24} />
                  <div><div className="kpi-label">Application updates</div><div className="kpi-num">{notifications.length}</div></div>
                </div>
              </section>

              <div className="user-sections-grid">
                <section className="user-section-panel">
                  <div className="section-title-row">
                    <h2>My applications</h2>
                    <span className="badge-count">{applications.length}</span>
                  </div>
                  {renderApplications(applications.slice(0, 3))}
                  <button className="candidate-text-link" onClick={() => navigate('/user/applications')}>
                    View all applications
                  </button>
                </section>

                <section className="user-section-panel">
                  <div className="section-title-row">
                    <h2>Explore open roles</h2>
                    <span className="badge-count">{availableJobs.length}</span>
                  </div>
                  {availableJobs.length
                    ? <div className="user-jobs-list">{availableJobs.slice(0, 3).map(renderJob)}</div>
                    : <p className="applied-sub">There are no new active positions right now.</p>}
                  <button className="candidate-text-link" onClick={() => navigate('/user/jobs')}>
                    Browse all jobs
                  </button>
                </section>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
