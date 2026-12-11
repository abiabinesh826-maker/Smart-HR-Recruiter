import React, { useState, useEffect, useRef } from 'react';
import {
  IconSparkles, IconSearch, IconUsers, IconBriefcase,
  IconAiMaskLogo, IconLogOut
} from './icons';

export default function Navbar({ searchTerm, setSearchTerm, candidatesCount, jobsCount,
  onOpenQuickAdd, currentUser, onLogout, onSwitchToUser }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const name  = currentUser?.name  || 'Admin';
  const email = currentUser?.email || 'Not available';
  const role  = currentUser?.role  || 'admin';
  const title = currentUser?.title || 'Lead Talent Partner';
  const av    = currentUser?.avatar || currentUser?.name?.charAt(0) || 'A';

  // Close dropdown when clicking outside the menu
  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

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

        <div className="user-menu-wrap" ref={menuRef}>
          <div className="admin-user-pill">
            <button
              type="button"
              className="admin-user-trigger"
              onClick={() => setMenuOpen(prev => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
            >
              <div className="admin-avatar">{av}</div>
              <div className="admin-user-info">
                <span className="admin-user-name">{name}</span>
                <span className="admin-user-role">{title}</span>
              </div>
            </button>
            {onLogout && (
              <button type="button" className="admin-logout-btn" onClick={onLogout} title="Log out">
                <IconLogOut size={15}/>
              </button>
            )}
          </div>

          {menuOpen && (
            <div className="user-dropdown-menu" role="menu">
              <div className="user-dropdown-header">
                <div className="user-dropdown-name">{name}</div>
                <div className="user-dropdown-email">{email}</div>
                <span className="user-dropdown-role">{role}</span>
              </div>
              {onLogout && (
                <button
                  type="button"
                  className="user-dropdown-logout"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                >
                  <IconLogOut size={14} /> Log out
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
