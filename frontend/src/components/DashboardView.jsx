import React from 'react';
import {
  IconBriefcase, IconUsers, IconAward, IconSparkles,
  IconCheckCircle, IconClock, IconChevronRight
} from './icons';

export default function DashboardView({ jobs, candidates, onSelectCandidate, onNavigateTab, onOpenQuickAdd }) {
  const activeJobs     = jobs.filter(j => j.status === 'Active');
  const total          = candidates.length;
  const avgMatch       = total ? Math.round(candidates.reduce((s, c) => s + (c.matchScore || 0), 0) / total) : 0;
  const inInterview    = candidates.filter(c => c.stage?.includes('interview')).length;
  const offers         = candidates.filter(c => c.stage === 'offer' || c.stage === 'hired').length;
  const topCandidates  = [...candidates].sort((a, b) => b.matchScore - a.matchScore).slice(0, 5);

  return (
    <div className="view-container">
     
      <div className="dash-hero">
        <div>
          <div className="dash-hero-tag"><IconSparkles size={13}/> AI-Driven Talent Intelligence</div>
          <h1 className="dash-hero-title">Welcome back, Talent Partner</h1>
          <p className="dash-hero-sub">
            AI engine processed <strong>{total} candidates</strong> across <strong>{activeJobs.length} active roles</strong>.
            {' '}<strong>{inInterview}</strong> in active interview loops.
          </p>
        </div>
        <div className="dash-hero-actions">
          <button className="dash-btn-primary" onClick={onOpenQuickAdd}>
            <IconSparkles size={15}/> Screen Resume
          </button>
          <button className="dash-btn-secondary" onClick={() => onNavigateTab('copilot')}>
            Chat with Copilot
          </button>
        </div>
      </div>

     
      <div className="kpi-grid">
        {[
          { label: 'Active Requisitions',    value: activeJobs.length, icon: IconBriefcase, color: 'blue',   note: `${activeJobs.length} open roles` },
          { label: 'Candidates Screened',    value: total,             icon: IconUsers,     color: 'purple', note: '100% AI-parsed' },
          { label: 'Avg. Match Score',       value: `${avgMatch}%`,    icon: IconAward,     color: 'amber',  note: 'High alignment' },
          { label: 'Active Interview Loops', value: inInterview,       icon: IconClock,     color: 'green',  note: 'Tech & HR evals' },
          { label: 'Offers Extended',        value: offers,            icon: IconCheckCircle, color: 'teal', note: 'Closing pipeline' },
        ].map((k, i) => (
          <div className="kpi-card" key={i}>
            <div className="kpi-top">
              <span className="kpi-label">{k.label}</span>
              <span className={`kpi-icon ${k.color}`}><k.icon size={17}/></span>
            </div>
            <div className="kpi-value">{k.value}</div>
            <div className="kpi-note">{k.note}</div>
          </div>
        ))}
      </div>

      <div className="dash-section">
        <div className="dash-section-header">
          <h2>Top Matched Candidates</h2>
          <button className="dash-see-all" onClick={() => onNavigateTab('pipeline')}>
            See Pipeline <IconChevronRight size={14}/>
          </button>
        </div>
        <div className="cand-list">
          {topCandidates.map(c => (
            <div className="cand-row" key={c.id} onClick={() => onSelectCandidate(c)}>
              <div className="cand-avatar-sm">{c.name.charAt(0)}</div>
              <div className="cand-info-col">
                <span className="cand-name">{c.name}</span>
                <span className="cand-role-sm">{c.role}</span>
              </div>
              <div className="cand-match-badge">{c.matchScore}%</div>
              <div className={`cand-stage-pill stage-${c.stage}`}>{c.stage?.replace('_', ' ')}</div>
              <IconChevronRight size={15} className="cand-row-arrow"/>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
