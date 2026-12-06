import React, { useState, useEffect } from 'react';
import { IconTrendingUp, IconAward, IconUsers, IconBriefcase, IconClock } from './icons';
import { apiFetch } from '../utils/api';

export default function AnalyticsView({ candidates = [], jobs = [] }) {
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);

 
  useEffect(() => {
    async function loadAnalytics() {
      try {
        const res = await apiFetch('/analytics');
        if (res.ok) {
          const data = await res.json();
          setAnalyticsData(data);
        }
      } catch (err) {
        console.log('Backend analytics offline, using local data');
      } finally {
        setLoading(false);
      }
    }
    loadAnalytics();
  }, []);

  
  const total = analyticsData?.metrics?.totalScreened ?? candidates.length;
  const avgMatch = analyticsData?.metrics?.averageMatchScore ?? (total ? Math.round(candidates.reduce((s, c) => s + (c.matchScore || 0), 0) / total) : 0);
  const inOffers = analyticsData?.metrics?.offersExtended ?? candidates.filter(c => c.stage === 'offer' || c.stage === 'hired').length;
  const inInterviews = analyticsData?.metrics?.activeLoops ?? candidates.filter(c => c.stage?.includes('interview')).length;

  const appliedCount = analyticsData?.stageCounts?.applied ?? candidates.filter(c => c.stage === 'applied').length;
  const screenCount = analyticsData?.stageCounts?.screen ?? candidates.filter(c => c.stage === 'screen' || c.stage === 'ai_screened').length;

  const stageBreakdown = [
    { label: 'Applied & Sourced', count: appliedCount, pct: 100, color: '#64748b' },
    { label: 'AI Screened', count: screenCount, pct: 75, color: '#0284c7' },
    { label: 'Interview Loops', count: inInterviews, pct: 45, color: '#8b5cf6' },
    { label: 'Offer & Hired', count: inOffers, pct: 25, color: '#10b981' }
  ];

  return (
    <div className="view-container">
      <div className="view-header">
        <div>
          <h1 className="view-title">Talent Intelligence Analytics</h1>
          <p className="view-sub">Hiring velocity, funnel conversion rates, and ATS screening performance metrics.</p>
        </div>
      </div>

      
      <div className="kpi-grid" style={{marginBottom: 24}}>
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Avg. Time-to-Screen</span>
            <span className="kpi-icon blue"><IconClock size={16}/></span>
          </div>
          <div className="kpi-value">4.2 min</div>
          <div className="kpi-note" style={{color: '#10b981'}}>↓ 92% vs manual screening</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Overall Alignment</span>
            <span className="kpi-icon amber"><IconAward size={16}/></span>
          </div>
          <div className="kpi-value">{avgMatch}%</div>
          <div className="kpi-note">Semantic match benchmark</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Candidate Pass-Through</span>
            <span className="kpi-icon purple"><IconTrendingUp size={16}/></span>
          </div>
          <div className="kpi-value">38.5%</div>
          <div className="kpi-note">Screener to interview rate</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Offer Acceptance</span>
            <span className="kpi-icon teal"><IconUsers size={16}/></span>
          </div>
          <div className="kpi-value">91.2%</div>
          <div className="kpi-note">Last 90 days across 4 departments</div>
        </div>
      </div>

      <div className="user-sections-grid" style={{gridTemplateColumns: '1.2fr 1fr'}}>
        {/* Recruitment Funnel */}
        <div className="user-section-panel">
          <div className="section-title-row">
            <h2>Recruitment Funnel Velocity</h2>
            <span className="badge-count">Live Pipeline</span>
          </div>

          <div style={{display: 'flex', flexDirection: 'column', gap: 16, marginTop: 10}}>
            {stageBreakdown.map((s, idx) => (
              <div key={idx} style={{display: 'flex', flexDirection: 'column', gap: 6}}>
                <div style={{display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem'}}>
                  <strong style={{color: 'var(--text-main)'}}>{s.label}</strong>
                  <span style={{color: 'var(--text-muted)'}}>{s.count} candidates ({s.pct}%)</span>
                </div>
                <div style={{width: '100%', height: 10, background: 'rgba(148, 163, 184, 0.15)', borderRadius: 6, overflow: 'hidden'}}>
                  <div 
                    style={{
                      width: `${s.pct}%`, 
                      height: '100%', 
                      background: s.color, 
                      borderRadius: 6,
                      transition: 'width 0.6s ease'
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Requisition Velocity */}
        <div className="user-section-panel">
          <div className="section-title-row">
            <h2>Department Health</h2>
            <span className="badge-count">{analyticsData?.metrics?.activeRequisitions ?? jobs.length} Active</span>
          </div>

          <div style={{display: 'flex', flexDirection: 'column', gap: 10, marginTop: 6}}>
            {jobs.map(job => (
              <div key={job.id} className="applied-card" style={{padding: 12}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                  <strong style={{fontSize: '0.88rem'}}>{job.title}</strong>
                  <span className="badge-class" style={{fontSize: '0.72rem'}}>{job.department}</span>
                </div>
                <div style={{display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4}}>
                  <span>{job.applicants || 0} Applicants</span>
                  <span style={{color: '#10b981', fontWeight: 600}}>Health: Strong</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
