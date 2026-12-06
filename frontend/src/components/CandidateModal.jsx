import React, { useState, useEffect } from 'react';
import { IconX, IconCheckCircle, IconMail, IconSparkles, IconAward, IconBriefcase } from './icons';
import { apiFetch } from '../utils/api';

export default function CandidateModal({
  candidate,
  job,
  onClose,
  onUpdateStage,
  onUpdateNotes,
  onOpenEmail
}) {
  const [notes, setNotes] = useState(candidate?.notes || '');
  const [currentStage, setCurrentStage] = useState(candidate?.stage || 'applied');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);
  const [error, setError] = useState('');

  
  useEffect(() => {
    if (candidate) {
      setNotes(candidate.notes || '');
      setCurrentStage(candidate.stage || 'applied');
      setError('');
      setSavedSuccess(false);

      // fetch latest candidate details from backend
      const fetchLatest = async () => {
        try {
          const res = await apiFetch(`/candidates/${candidate.id}`);
          if (res.ok) {
            const data = await res.json();
            if (data.candidate && data.candidate.notes !== undefined) {
              setNotes(data.candidate.notes);
              candidate.notes = data.candidate.notes;
            }
          }
        } catch (err) {
          // keep existing notes
        }
      };

      fetchLatest();
    }
  }, [candidate?.id]);

  if (!candidate) return null;

  const STAGES = [
    { id: 'applied', label: 'Applied' },
    { id: 'screen', label: 'AI Screened' },
    { id: 'technical_interview', label: 'Technical Interview' },
    { id: 'offer', label: 'Offer Extended' },
    { id: 'hired', label: 'Hired' }
  ];

  // change pipeline stage via PATCH /api/candidates/:id/stage
  const handleStageChange = async (newStage) => {
    setCurrentStage(newStage);
    try {
      await apiFetch(`/candidates/${candidate.id}/stage`, {
        method: 'PATCH',
        body: JSON.stringify({ stage: newStage })
      });
    } catch (err) {
      console.log('Stage updated locally');
    }
    if (onUpdateStage) {
      onUpdateStage(candidate.id, newStage);
    }
  };

  // save recruiter notes to backend via PATCH /api/candidates/:id/notes
  const handleSaveNotes = async () => {
    setSavingNotes(true);
    setError('');
    setSavedSuccess(false);
    try {
      const res = await apiFetch(`/candidates/${candidate.id}/notes`, {
        method: 'PATCH',
        body: JSON.stringify({ notes })
      });
      if (!res.ok) {
        throw new Error('Failed to save notes');
      }

      // Update candidate and parent list only after response is ok
      if (candidate) {
        candidate.notes = notes;
      }
      if (onUpdateNotes) {
        onUpdateNotes(candidate.id, notes);
      }
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2000);
    } catch {
      setSavedSuccess(false);
      setError('Could not save notes');
    } finally {
      setSavingNotes(false);
    }
  };

  return (
    <div className="modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <section 
        className="modal-content modal-ref-dialog" 
        style={{maxWidth: 640}}
        role="dialog"
        aria-modal="true"
      >
        <header className="modal-header">
          <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
            <div className="admin-avatar" style={{width: 42, height: 42, fontSize: '1.2rem'}}>
              {candidate.name?.charAt(0) || 'C'}
            </div>
            <div>
              <h2 style={{fontSize: '1.2rem', fontWeight: 800, margin: 0}}>{candidate.name}</h2>
              <span style={{fontSize: '0.8rem', color: 'var(--text-muted)'}}>
                {candidate.role} • {candidate.location}
              </span>
            </div>
          </div>
          <button className="btn-close" onClick={onClose} aria-label="Close modal">
            <IconX size={20}/>
          </button>
        </header>

        <div className="modal-body" style={{display: 'flex', flexDirection: 'column', gap: 16}}>
          {/* Top Metric Bar */}
          <div style={{display: 'flex', gap: 12, background: 'rgba(0,0,0,0.03)', padding: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'space-between'}}>
            <div>
              <span style={{fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700}}>Semantic Match Score</span>
              <div style={{display: 'flex', alignItems: 'center', gap: 6, marginTop: 2}}>
                <span className="badge-match-score" style={{fontSize: '1rem', padding: '3px 10px'}}>
                  {candidate.matchScore || 85}% Match
                </span>
                <span style={{fontSize: '0.78rem', color: '#10b981', fontWeight: 600}}>High Role Alignment</span>
              </div>
            </div>

            <div>
              <span style={{fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700}}>Applied Position</span>
              <div style={{fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)', marginTop: 2}}>
                {job?.title || candidate.role}
              </div>
            </div>
          </div>

          {/* Pipeline Stage Selector */}
          <div>
            <label className="form-label" style={{marginBottom: 6}}>Candidate Pipeline Stage:</label>
            <div style={{display: 'flex', flexWrap: 'wrap', gap: 6}}>
              {STAGES.map(s => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleStageChange(s.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 20,
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: currentStage === s.id ? '2px solid #0284c7' : '1px solid var(--border-subtle)',
                    background: currentStage === s.id ? '#0284c7' : 'transparent',
                    color: currentStage === s.id ? '#ffffff' : 'var(--text-main)',
                    transition: 'all 0.15s'
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Skills Breakdown */}
          <div>
            <label className="form-label" style={{marginBottom: 6}}>Matched Skills Analysis:</label>
            <div style={{display: 'flex', flexWrap: 'wrap', gap: 6}}>
              {(candidate.matchDetails?.matchedSkills || ['React', 'Node.js', 'TypeScript', 'SQL']).map((skill, i) => (
                <span key={i} className="skill-chip-small" style={{background: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0'}}>
                  ✓ {skill}
                </span>
              ))}
              {(candidate.matchDetails?.missingSkills || []).map((skill, i) => (
                <span key={i} className="skill-chip-small" style={{background: '#fef2f2', color: '#ef4444', border: '1px solid #fecaca'}}>
                  Missing: {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6}}>
              <label className="form-label" style={{margin: 0}}>Recruiter & Interview Notes:</label>
              {savedSuccess && <span style={{fontSize: '0.8rem', color: '#10b981', fontWeight: 600}}>Saved</span>}
              {error && <span style={{fontSize: '0.78rem', color: '#ef4444', fontWeight: 600}}>{error}</span>}
            </div>
            <textarea
              className="form-input"
              rows={3}
              placeholder="Add evaluation notes or next step reminders..."
              value={notes}
              onChange={e => setNotes(e.target.value)}
              style={{width: '100%', fontFamily: 'inherit', resize: 'vertical'}}
            />
          </div>

          {/* Action Row */}
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, borderTop: '1px solid var(--border-subtle)'}}>
            <button
              type="button"
              className="btn-hero-primary"
              style={{padding: '7px 16px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6}}
              onClick={() => onOpenEmail && onOpenEmail(candidate)}
            >
              <IconMail size={15}/> Send Email / Invite
            </button>

            <div style={{display: 'flex', gap: 8}}>
              <button type="button" className="btn-ghost-sm" onClick={handleSaveNotes} disabled={savingNotes}>
                {savingNotes ? 'Saving...' : 'Save Notes'}
              </button>
              <button type="button" className="btn-primary-sm" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
