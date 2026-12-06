import React from 'react';
import {
  IconDashboard, IconBriefcase, IconUsers, IconFileSearch,
  IconBookOpen, IconMail, IconBot, IconTrendingUp, IconSparkles, IconClock
} from './icons';

const NAV_ITEMS = [
  { id: 'dashboard',  label: 'Dashboard',          icon: IconDashboard },
  { id: 'jobs',       label: 'Job Requisitions',    icon: IconBriefcase, countKey: 'jobs' },
  { id: 'pipeline',   label: 'Candidate Pipeline',  icon: IconUsers,     countKey: 'candidates' },
  { id: 'screener',   label: 'AI Resume Screener',  icon: IconFileSearch, highlight: true },
  { id: 'interviews', label: 'AI Interview Kits',   icon: IconBookOpen },
  { id: 'emails',     label: 'Outreach Hub',        icon: IconMail },
  { id: 'copilot',    label: 'Recruiter Copilot',   icon: IconBot, isAi: true },
  { id: 'analytics',  label: 'Hiring Analytics',    icon: IconTrendingUp },
  { id: 'history',    label: 'History',             icon: IconClock },
];

export default function Sidebar({ activeTab, setActiveTab, counts = {} }) {
  return (
    <aside className="admin-sidebar">
      <div className="sidebar-section-label">MAIN NAVIGATION</div>
      <nav className="sidebar-nav">
        {NAV_ITEMS.map(item => {
          const Icon    = item.icon;
          const isActive = activeTab === item.id;
          const count   = item.countKey ? counts[item.countKey] : null;
          return (
            <button
              key={item.id}
              className={`sidebar-btn ${isActive ? 'active' : ''} ${item.highlight ? 'highlight' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              <span className="sidebar-icon"><Icon size={17}/></span>
              <span className="sidebar-label">{item.label}</span>
              {item.isAi && <span className="sidebar-ai-tag">AI</span>}
              {count != null && <span className="sidebar-count">{count}</span>}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer-card">
        <div className="sfc-header">
          <IconSparkles size={15} color="#a78bfa"/>
          <span>Smart ATS Active</span>
        </div>
        <p className="sfc-desc">Semantic matching, skills gap detection & structured scoring.</p>
        <div className="sfc-badge">
          <span className="sfc-dot"/>
          <span>Gemini Intelligence v3.8</span>
        </div>
      </div>
    </aside>
  );
}
