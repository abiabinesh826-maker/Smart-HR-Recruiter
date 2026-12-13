import React, { useState, useEffect } from 'react';
import { IconX, IconMail } from './icons';
import { api, apiFetch } from '../utils/api';

export default function CandidateModal({
  candidate,
  job,
  onClose,
  onUpdateStage,
  onUpdateNotes,
  onUpdateCandidate,
  onOpenEmail
}) {
  const [notes, setNotes] = useState(candidate?.notes || '');
  const [currentStage, setCurrentStage] = useState(candidate?.stage || 'applied');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);
  const [error, setError] = useState('');
  const [profileData, setProfileData] = useState(null);
  const [resumeInfo, setResumeInfo] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [downloadingResume, setDownloadingResume] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [scanSummary, setScanSummary] = useState('');

  
  useEffect(() => {
    if (candidate) {
      setNotes(candidate.notes || '');
      setCurrentStage(candidate.stage || 'applied');
      setError('');
      setSavedSuccess(false);
      setScanError('');
      setScanSummary(candidate.matchDetails?.summary || '');
      setProfileData(null);
      setResumeInfo(null);
      setProfileLoading(true);

      // fetch latest candidate details and profile/resume from backend
      const fetchLatest = async () => {
        try {
          const [candRes, profRes] = await Promise.all([
            apiFetch(`/candidates/${candidate.id}`).catch(() => null),
            api.candidates.getProfile(candidate.id).catch(() => null)
          ]);
          if (candRes && candRes.ok) {
            const data = await candRes.json();
            if (data.candidate && data.candidate.notes !== undefined) {
              setNotes(data.candidate.notes);
            }
          }
          if (profRes) {
            setProfileData(profRes.profile || null);
            setResumeInfo(profRes.resume || null);
          }
        } catch {
          // keep existing notes
        } finally {
          setProfileLoading(false);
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
    } catch {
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

      // Update parent list only after response is ok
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

  const handleDownloadResume = async () => {
    setScanError('');
    setDownloadingResume(true);
    try {
      await api.candidates.downloadResume(candidate.id, resumeInfo?.name || 'resume');
    } catch (err) {
      setScanError(err.message || 'Could not download resume.');
    } finally {
      setDownloadingResume(false);
    }
  };

  const handleScanResume = async () => {
    setScanError('');
    setScanning(true);
    try {
      const result = await api.ai.screenCandidate(candidate.id);
      if (result.analysis?.summary) {
        setScanSummary(result.analysis.summary);
      }
      if (result.candidate && onUpdateCandidate) {
        onUpdateCandidate(result.candidate);
      }
    } catch (err) {
      setScanError(err.message || 'Could not scan candidate resume.');
    } finally {
      setScanning(false);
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
              <span style={{fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700}}>Skill Match Score</span>
              <div style={{display: 'flex', alignItems: 'center', gap: 6, marginTop: 2}}>
                <span className="badge-match-score" style={{fontSize: '1rem', padding: '3px 10px'}}>
                  {(!candidate.matchScore && !(candidate.matchDetails?.matchedSkills?.length) && !(candidate.matchDetails?.missingSkills?.length))
                    ? 'Not scanned yet'
                    : `${candidate.matchScore ?? 0}% Match`}
                </span>
                {candidate.hasProfile === false && candidate.hasResume === false ? (
                  <span style={{fontSize: '0.76rem', color: 'var(--text-muted)'}}>No resume yet</span>
                ) : (
                  <button
                    type="button"
                    className="btn-ghost-sm"
                    onClick={handleScanResume}
                    disabled={scanning}
                    style={{fontSize: '0.76rem', padding: '4px 10px', display: 'inline-flex', alignItems: 'center', gap: 4}}
                  >
                    {scanning ? 'Scanning...' : 'Scan resume'}
                  </button>
                )}
              </div>
            </div>

            <div>
              <span style={{fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700}}>Applied Position</span>
              <div style={{fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)', marginTop: 2}}>
                {job?.title || candidate.role}
              </div>
            </div>
          </div>

          {scanError && (
            <div className="auth-alert error" style={{marginBottom: 0}}>{scanError}</div>
          )}
          {scanSummary && (
            <div style={{fontSize: '0.8rem', color: 'var(--text-muted)', background: 'rgba(15, 23, 42, 0.4)', padding: '8px 12px', borderRadius: 8}}>
              {scanSummary}
            </div>
          )}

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

          {/* Profile and Resume */}
          <div style={{border: '1px solid var(--border-subtle)', borderRadius: 10, padding: 12}}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8}}>
              <label className="form-label" style={{margin: 0}}>Profile and Resume</label>
              {resumeInfo && (
                <button
                  type="button"
                  className="btn-ghost-sm"
                  onClick={handleDownloadResume}
                  disabled={downloadingResume}
                  style={{fontSize: '0.76rem', padding: '4px 10px'}}
                >
                  {downloadingResume ? 'Downloading...' : `Download resume (${resumeInfo.name})`}
                </button>
              )}
            </div>

            {profileLoading ? (
              <p style={{fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0}}>Loading profile...</p>
            ) : !profileData ? (
              <p style={{fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0}}>
                This candidate has not completed their profile yet.
              </p>
            ) : (
              <div style={{display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.8rem'}}>
                {(profileData.phone || profileData.location) && (
                  <div style={{color: 'var(--text-muted)'}}>
                    {[profileData.phone, profileData.location].filter(Boolean).join(' • ')}
                  </div>
                )}
                {profileData.skills?.length > 0 && (
                  <div style={{display: 'flex', flexWrap: 'wrap', gap: 6}}>
                    {profileData.skills.map((skill, idx) => (
                      <span key={idx} className="skill-chip-small">{skill}</span>
                    ))}
                  </div>
                )}
                {profileData.education?.length > 0 && (
                  <div>
                    <strong style={{color: 'var(--text-main)'}}>Education: </strong>
                    <span style={{color: 'var(--text-muted)'}}>
                      {profileData.education.map(e => [e.degree, e.school, e.year].filter(Boolean).join(' · ')).join(' | ')}
                    </span>
                  </div>
                )}
                {profileData.experience?.length > 0 && (
                  <div>
                    <strong style={{color: 'var(--text-main)'}}>Experience: </strong>
                    <span style={{color: 'var(--text-muted)'}}>
                      {profileData.experience.map(e => [e.title, e.company, e.period].filter(Boolean).join(' · ')).join(' | ')}
                    </span>
                  </div>
                )}
              </div>
            )}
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
