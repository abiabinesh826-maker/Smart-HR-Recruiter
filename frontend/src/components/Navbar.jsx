import React from 'react';
import { useNavigate } from '../router';
import { authService } from '../utils/authService';
import {
  IconSparkles, IconSearch, IconUsers, IconBriefcase,
  IconAiMaskLogo, IconBell, IconLogOut, IconUser
} from './icons';

export default function Navbar({ searchTerm, setSearchTerm, candidatesCount, jobsCount,
  onOpenQuickAdd, currentUser, onLogout, onSwitchToUser }) {

  const name  = currentUser?.name  || 'Admin';
  const title = currentUser?.title || 'Lead Talent Partner';
  const av    = currentUser?.avatar || currentUser?.name?.charAt(0) || 'A';

  return (
    <header className="admin-navbar">
      
      <div className="admin-nav-brand">
        <div className="admin-brand-icon">
          <IconAiMaskLogo size={28}/>
        </div>
        <div>
          <span className="admin-brand-name">SmartHR <span className="brand-ai">Recruiter</span></span>
          <span className="admin-brand-sub">AI Talent Intelligence</span>
        </div>
      </div>

     
      <div className="admin-search-wrap">
        <IconSearch size={16} className="admin-search-icon"/>
        <input
          className="admin-search-input"
          placeholder="Search candidates, skills, jobs..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
        />
        {searchTerm && (
          <button className="admin-search-clear" onClick={() => setSearchTerm('')}>×</button>
        )}
      </div>

      <div className="admin-nav-right">
        <div className="admin-stats-pill">
          <span><IconBriefcase size={13}/> <strong>{jobsCount}</strong> Jobs</span>
          <span className="stat-sep">|</span>
          <span><IconUsers size={13}/> <strong>{candidatesCount}</strong> Candidates</span>
        </div>

        <button className="admin-btn-screen" onClick={onOpenQuickAdd}>
          <IconSparkles size={15}/>
          <span>Screen Resume</span>
        </button>

        {onSwitchToUser && (
          <button className="admin-btn-portal" onClick={onSwitchToUser} title="Candidate Portal">
            👤 Candidate
          </button>
        )}

        <div className="admin-user-pill">
          <div className="admin-avatar">{av}</div>
          <div className="admin-user-info">
            <span className="admin-user-name">{name}</span>
            <span className="admin-user-role">{title}</span>
          </div>
          {onLogout && (
            <button className="admin-logout-btn" onClick={onLogout} title="Log out">
              <IconLogOut size={15}/>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
