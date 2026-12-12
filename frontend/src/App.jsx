import React, { useState, useEffect, useMemo } from 'react';
import { Router, useLocation, useNavigate } from './router';
import { INITIAL_JOBS, INITIAL_CANDIDATES } from './data/mockData';
import { authService } from './utils/authService';
import { api } from './utils/api';

// Auth Components
import AuthLayout from './components/AuthLayout';
import LoginPage from './components/LoginPage';
import SignupPage from './components/SignupPage';
import ForgotPasswordPage from './components/ForgotPasswordPage';
import ResetPasswordPage from './components/ResetPasswordPage';
import RoleVerification from './components/RoleVerification';
import ProtectedRoute from './components/ProtectedRoute';

// Landing & User Portal
import LandingPage from './components/LandingPage';
import UserDashboard from './components/UserDashboard';

// Admin / Recruiter Components
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import DashboardView from './components/DashboardView';
import JobsView from './components/JobsView';
import PipelineView from './components/PipelineView';
import ResumeScreenerView from './components/ResumeScreenerView';
import InterviewKitView from './components/InterviewKitView';
import EmailGeneratorView from './components/EmailGeneratorView';
import RecruiterCopilot from './components/RecruiterCopilot';
import AnalyticsView from './components/AnalyticsView';
import HistoryView from './components/HistoryView';
import CandidateModal from './components/CandidateModal';

import './index.css';
import './App.css';

const VALID_ADMIN_TABS = [
  'dashboard',
  'jobs',
  'pipeline',
  'screener',
  'interviews',
  'emails',
  'copilot',
  'analytics',
  'history'
];

function MainApp() {
  const location = useLocation();
  const navigate = useNavigate();

  // App State with Live Backend Sync
  const [jobs, setJobs] = useState(INITIAL_JOBS);
  const [candidates, setCandidates] = useState(INITIAL_CANDIDATES);
  // Keep last active admin view across F5 refresh
  const [activeTab, setActiveTab] = useState(() => {
    const saved = sessionStorage.getItem('smarthr_active_view');
    return VALID_ADMIN_TABS.includes(saved) ? saved : 'dashboard';
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [preselectedJobId, setPreselectedJobId] = useState('');
  const [preselectedCandidateForEmail, setPreselectedCandidateForEmail] = useState(null);
  const [selectedJobFilter, setSelectedJobFilter] = useState('all');

  const currentUser = authService.getCurrentUser('admin');

  // Sync with Backend API on Mount
  useEffect(() => {
    let mounted = true;
    async function loadData() {
      try {
        const [liveJobs, liveCandidates] = await Promise.all([
          api.jobs.getAll(),
          api.candidates.getAll()
        ]);
        if (mounted) {
          if (liveJobs && liveJobs.length > 0) setJobs(liveJobs);
          if (liveCandidates && liveCandidates.length > 0) setCandidates(liveCandidates);
        }
      } catch (err) {
        console.warn('Backend sync note: Running with local memory store.', err);
      }
    }
    loadData();
    return () => { mounted = false; };
  }, []);

  // Open History tab when the URL is /admin/history
  useEffect(() => {
    if (location.pathname === '/admin/history') {
      setActiveTab('history');
    }
  }, [location.pathname]);

  // Switch admin tabs, save to sessionStorage, and update URL for /admin/history
  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    if (VALID_ADMIN_TABS.includes(tabId)) {
      sessionStorage.setItem('smarthr_active_view', tabId);
    }
    if (tabId === 'history') {
      navigate('/admin/history');
    } else if (location.pathname === '/admin/history') {
      navigate('/admin/dashboard');
    }
  };

  // Handlers for Jobs
  const handleAddJob = (newJob) => {
    setJobs(prev => {
      if (prev.some(j => j.id === newJob.id)) return prev;
      return [newJob, ...prev];
    });
  };

  const handleDeleteJob = (jobId) => {
    setJobs(prev => prev.filter(j => j.id !== jobId));
  };

  const handleSelectJobForScreening = (jobId) => {
    setPreselectedJobId(jobId);
    setActiveTab('screener');
  };

  // Handlers for Candidates
  const handleAddCandidate = async (newCand) => {
    setCandidates(prev => [newCand, ...prev]);
    if (newCand.targetJobId) {
      setJobs(prev => prev.map(j => j.id === newCand.targetJobId ? { ...j, applicants: (j.applicants || 0) + 1 } : j));
    }
    await api.candidates.create(newCand);
  };

  const handleUpdateCandidateStage = (candId, newStage) => {
    setCandidates(prev => prev.map(c => c.id === candId ? { ...c, stage: newStage } : c));
    if (selectedCandidate && selectedCandidate.id === candId) {
      setSelectedCandidate(prev => ({ ...prev, stage: newStage }));
    }
  };

  const handleUpdateCandidateNotes = (candId, notes) => {
    setCandidates(prev => {
      const updated = prev.map(c => c.id === candId ? { ...c, notes } : c);
      // Update localStorage copy smarthr_candidates too
      try {
        const saved = localStorage.getItem('smarthr_candidates');
        const list = saved ? JSON.parse(saved) : updated;
        if (Array.isArray(list)) {
          const nextSaved = list.map(c => c.id === candId ? { ...c, notes } : c);
          localStorage.setItem('smarthr_candidates', JSON.stringify(nextSaved));
        }
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
    if (selectedCandidate && selectedCandidate.id === candId) {
      setSelectedCandidate(prev => ({ ...prev, notes }));
    }
  };

  const handleUpdateCandidateMatch = (updatedCand) => {
    if (!updatedCand?.id) return;
    setCandidates(prev => {
      const updated = prev.map(c => c.id === updatedCand.id ? { ...c, ...updatedCand } : c);
      try {
        const saved = localStorage.getItem('smarthr_candidates');
        const list = saved ? JSON.parse(saved) : updated;
        if (Array.isArray(list)) {
          const nextSaved = list.map(c => c.id === updatedCand.id ? { ...c, ...updatedCand } : c);
          localStorage.setItem('smarthr_candidates', JSON.stringify(nextSaved));
        }
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
    if (selectedCandidate && selectedCandidate.id === updatedCand.id) {
      setSelectedCandidate(prev => ({ ...prev, ...updatedCand }));
    }
  };

  const handleOpenEmailWithCandidate = (cand) => {
    setPreselectedCandidateForEmail(cand);
    setActiveTab('emails');
  };

  // Filter candidates based on global search term in admin portal
  const filteredCandidates = useMemo(() => {
    if (!searchTerm.trim()) return candidates;
    const term = searchTerm.toLowerCase();
    return candidates.filter(c =>
      c.name?.toLowerCase().includes(term) ||
      c.role?.toLowerCase().includes(term) ||
      c.notes?.toLowerCase().includes(term) ||
      c.matchDetails?.matchedSkills?.some(s => s.toLowerCase().includes(term))
    );
  }, [candidates, searchTerm]);

  const pathname = location.pathname;

  // ROUTE RENDERING
  if (pathname === '/') {
    return <LandingPage />;
  }

  if (pathname === '/login') {
    return (
      <AuthLayout>
        <LoginPage />
      </AuthLayout>
    );
  }

  if (pathname === '/admin/login' || pathname === '/admin-login') {
    return (
      <AuthLayout>
        <LoginPage adminMode />
      </AuthLayout>
    );
  }

  if (pathname === '/signup') {
    return (
      <AuthLayout>
        <SignupPage />
      </AuthLayout>
    );
  }

  if (pathname === '/forgot-password') {
    return (
      <AuthLayout>
        <ForgotPasswordPage />
      </AuthLayout>
    );
  }

  if (pathname === '/reset-password') {
    return (
      <AuthLayout>
        <ResetPasswordPage />
      </AuthLayout>
    );
  }

  if (pathname === '/verify-role') {
    return (
      <AuthLayout>
        <RoleVerification />
      </AuthLayout>
    );
  }

  if (pathname.startsWith('/user/')) {
    return (
      <ProtectedRoute allowedRole="user">
        <UserDashboard jobs={jobs} />
      </ProtectedRoute>
    );
  }

  // Admin Portal (default for /admin/dashboard or any other route)
  return (
    <ProtectedRoute allowedRole="admin">
      <div className="admin-app-root">
        <Navbar
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          candidatesCount={candidates.length}
          jobsCount={jobs.length}
          onOpenQuickAdd={() => {
            setPreselectedJobId('');
            setActiveTab('screener');
          }}
          currentUser={currentUser}
          onLogout={() => {
            sessionStorage.removeItem('smarthr_active_view');
            authService.logout('admin');
            navigate('/');
          }}
          onSwitchToUser={async () => {
            await authService.switchRole('user', 'admin');
            navigate('/user/dashboard');
          }}
        />

        <div className="admin-layout-body">
          <Sidebar
            activeTab={activeTab}
            setActiveTab={handleSelectTab}
            counts={{
              jobs: jobs.length,
              candidates: candidates.length
            }}
          />

          <main className="admin-main-content">
            {activeTab === 'dashboard' && (
              <DashboardView
                jobs={jobs}
                candidates={filteredCandidates}
                onSelectCandidate={setSelectedCandidate}
                onNavigateTab={setActiveTab}
                onOpenQuickAdd={() => {
                  setPreselectedJobId('');
                  setActiveTab('screener');
                }}
              />
            )}

            {activeTab === 'jobs' && (
              <JobsView
                jobs={jobs}
                candidates={candidates}
                onAddJob={handleAddJob}
                onDeleteJob={handleDeleteJob}
                onSelectJobForScreening={handleSelectJobForScreening}
                onUpdateCandidate={handleUpdateCandidateMatch}
              />
            )}

            {activeTab === 'pipeline' && (
              <PipelineView
                candidates={filteredCandidates}
                jobs={jobs}
                onUpdateCandidateStage={handleUpdateCandidateStage}
                onUpdateCandidate={handleUpdateCandidateMatch}
                onSelectCandidate={setSelectedCandidate}
                onOpenEmailWithCandidate={handleOpenEmailWithCandidate}
                selectedJobFilter={selectedJobFilter}
                setSelectedJobFilter={setSelectedJobFilter}
              />
            )}

            {activeTab === 'screener' && (
              <ResumeScreenerView
                jobs={jobs}
                candidates={candidates}
                preselectedJobId={preselectedJobId}
                onAddCandidate={handleAddCandidate}
                onUpdateCandidate={handleUpdateCandidateMatch}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === 'interviews' && (
              <InterviewKitView jobs={jobs} />
            )}

            {activeTab === 'emails' && (
              <EmailGeneratorView
                candidates={candidates}
                jobs={jobs}
                preselectedCandidate={preselectedCandidateForEmail}
              />
            )}

            {activeTab === 'copilot' && (
              <RecruiterCopilot
                jobs={jobs}
                candidates={candidates}
                onNavigateTab={setActiveTab}
                onSelectCandidate={setSelectedCandidate}
              />
            )}

            {activeTab === 'analytics' && (
              <AnalyticsView
                jobs={jobs}
                candidates={candidates}
              />
            )}

            {activeTab === 'history' && (
              <HistoryView />
            )}
          </main>
        </div>

        {selectedCandidate && (
          <CandidateModal
            candidate={selectedCandidate}
            job={jobs.find(j => j.id === selectedCandidate.targetJobId)}
            onClose={() => setSelectedCandidate(null)}
            onUpdateStage={handleUpdateCandidateStage}
            onUpdateNotes={handleUpdateCandidateNotes}
            onUpdateCandidate={handleUpdateCandidateMatch}
            onOpenEmail={(cand) => {
              setSelectedCandidate(null);
              handleOpenEmailWithCandidate(cand);
            }}
          />
        )}
      </div>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <Router>
      <MainApp />
    </Router>
  );
}
