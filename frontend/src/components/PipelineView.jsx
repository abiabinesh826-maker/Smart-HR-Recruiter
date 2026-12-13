import React, { useState, useEffect } from 'react';
import { IconMail, IconMapPin } from './icons';
import { INITIAL_CANDIDATES } from '../data/mockData';
import { api, apiFetch } from '../utils/api';

const STAGES = [
  { id: 'applied', label: 'Applied', color: '#64748b' },
  { id: 'screen', label: 'AI Screened', color: '#2563eb' },
  { id: 'technical_interview', label: 'Technical Interview', color: '#7c3aed' },
  { id: 'offer', label: 'Offer Extended', color: '#047857' },
  { id: 'hired', label: 'Hired', color: '#15803d' }
];

const getStageLabel = (stage) =>
  STAGES.find(item => item.id === stage)?.label || 'Applied';

const getCandidateStage = (stage) => {
  if (stage === 'screen' || stage === 'screened') return 'screen';
  if (stage === 'technical_interview' || stage === 'interview_tech' || stage === 'hr_interview') return 'technical_interview';
  if (stage === 'offer') return 'offer';
  if (stage === 'hired') return 'hired';
  return 'applied';
};

export default function PipelineView({
  candidates: propCandidates,
  jobs = [],
  onUpdateCandidateStage,
  onUpdateCandidate,
  onSelectCandidate,
  onOpenEmailWithCandidate,
  selectedJobFilter = 'all',
  setSelectedJobFilter
}) {
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [scanningId, setScanningId] = useState('');
  const [jobFilter, setJobFilter] = useState(selectedJobFilter || 'all');

  const currentFilter = setSelectedJobFilter ? selectedJobFilter : jobFilter;

  // load candidates from GET /api/candidates
  const loadCandidates = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/candidates');
      if (!res.ok) {
        throw new Error('Failed to load candidates');
      }
      const data = await res.json();
      const list = Array.isArray(data.candidates) ? data.candidates : [];
      setCandidates(list);
      localStorage.setItem('smarthr_candidates', JSON.stringify(list));
    } catch {
      setError('Could not connect to server. Showing saved candidates.');
      // fallback to localStorage or mock candidates
      const saved = localStorage.getItem('smarthr_candidates');
      if (saved) {
        setCandidates(JSON.parse(saved));
      } else {
        setCandidates(propCandidates && propCandidates.length > 0 ? propCandidates : INITIAL_CANDIDATES);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCandidates();
  }, []);

  // Keep local candidate notes and match details synced when parent list updates
  useEffect(() => {
    if (!Array.isArray(propCandidates) || propCandidates.length === 0) return;
    setCandidates(prev =>
      prev.map(c => {
        const updated = propCandidates.find(p => p.id === c.id);
        return updated ? { ...c, notes: updated.notes, matchScore: updated.matchScore, matchDetails: updated.matchDetails } : c;
      })
    );
  }, [propCandidates]);

  // update stage via PATCH /api/candidates/:id/stage
  const handleStageChange = async (candidateId, newStage) => {
    setError('');
    try {
      const res = await apiFetch(`/candidates/${candidateId}/stage`, {
        method: 'PATCH',
        body: JSON.stringify({ stage: newStage })
      });
      if (!res.ok) {
        throw new Error('Failed to update stage on server');
      }

      // update screen after successful response
      setCandidates(prev => {
        const nextList = prev.map(c => c.id === candidateId ? { ...c, stage: newStage } : c);
        localStorage.setItem('smarthr_candidates', JSON.stringify(nextList));
        return nextList;
      });

      if (onUpdateCandidateStage) {
        onUpdateCandidateStage(candidateId, newStage);
      }
    } catch {
      setError('Could not update stage on server. Updated locally.');
      // local fallback update
      setCandidates(prev => {
        const nextList = prev.map(c => c.id === candidateId ? { ...c, stage: newStage } : c);
        localStorage.setItem('smarthr_candidates', JSON.stringify(nextList));
        return nextList;
      });
      if (onUpdateCandidateStage) {
        onUpdateCandidateStage(candidateId, newStage);
      }
    }
  };

  const handleFilterChange = (e) => {
    const val = e.target.value;
    if (setSelectedJobFilter) {
      setSelectedJobFilter(val);
    } else {
      setJobFilter(val);
    }
  };

  const handleScanCandidate = async (candidateId) => {
    setError('');
    setScanningId(candidateId);
    try {
      const result = await api.ai.screenCandidate(candidateId);
      if (result.candidate) {
        setCandidates(prev => {
          const nextList = prev.map(c => c.id === candidateId ? { ...c, ...result.candidate } : c);
          localStorage.setItem('smarthr_candidates', JSON.stringify(nextList));
          return nextList;
        });
        if (onUpdateCandidate) {
          onUpdateCandidate(result.candidate);
        }
      }
    } catch (err) {
      setError(err.message || 'Could not scan candidate resume.');
    } finally {
      setScanningId('');
    }
  };

  const visibleCandidates = Array.isArray(propCandidates) && propCandidates.length > 0
    ? candidates.filter(candidate => propCandidates.some(p => p.id === candidate.id))
    : candidates;

  const filteredCandidates = currentFilter === 'all'
    ? visibleCandidates
    : visibleCandidates.filter(candidate => candidate.targetJobId === currentFilter);

  return (
    <div className="view-container">
      <div className="view-header">
        <div>
          <h1 className="view-title">Candidate Pipeline</h1>
          <p className="view-sub">
            Track {filteredCandidates.length} candidate{filteredCandidates.length === 1 ? '' : 's'} across hiring stages
          </p>
        </div>
        <div className="pipeline-controls">
          <label className="filter-item" htmlFor="pipeline-job-filter">
            Job
            <select
              id="pipeline-job-filter"
              value={currentFilter}
              onChange={handleFilterChange}
            >
              <option value="all">All jobs</option>
              {jobs.map(job => (
                <option key={job.id} value={job.id}>{job.title}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div style={{ padding: '8px 12px', marginBottom: '16px', background: '#fee2e2', color: '#b91c1c', borderRadius: '6px', fontSize: '0.85rem' }}>
          {error}
        </div>
      )}

      {/* Loading text */}
      {loading && (
        <p style={{ color: 'var(--text-muted)', padding: '20px 0' }}>Loading candidates...</p>
      )}

      {!loading && (
        <div className="kanban-board">
          {STAGES.map(stage => {
            const stageCandidates = filteredCandidates.filter(
              candidate => getCandidateStage(candidate.stage) === stage.id
            );

            return (
              <section className="kanban-column" key={stage.id} aria-label={`${stage.label} candidates`}>
                <header className="column-header" style={{ borderTopColor: stage.color }}>
                  <div className="column-title-row">
                    <h2 className="stage-title">{stage.label}</h2>
                    <span className="stage-counter">{stageCandidates.length}</span>
                  </div>
                </header>
                <div className="column-cards-list">
                  {stageCandidates.length ? stageCandidates.map(candidate => {
                    const job = jobs.find(item => item.id === candidate.targetJobId);
                    const score = candidate.matchScore || 0;
                    const scoreClass = score >= 85 ? 'score-high' : score >= 70 ? 'score-med' : 'score-low';
                    const skills = candidate.matchDetails?.matchedSkills || [];

                    return (
                      <article
                        className="kanban-candidate-card"
                        key={candidate.id}
                        onClick={() => onSelectCandidate && onSelectCandidate(candidate)}
                      >
                        <div className="card-top-row">
                          <div className="card-avatar">{candidate.name?.charAt(0) || '?'}</div>
                          <div className="card-meta">
                            <div className="candidate-name">{candidate.name || 'Unnamed candidate'}</div>
                            <span className="candidate-role-sub">{candidate.role || job?.title || 'Candidate'}</span>
                          </div>
                        </div>
                        <div className="candidate-tags-row">
                          {score === 0 && !skills.length && !(candidate.matchDetails?.missingSkills?.length) ? (
                            <span className="score-badge score-low">Not scanned yet</span>
                          ) : (
                            <span className={`score-badge ${scoreClass}`}>{score}% match</span>
                          )}
                          {candidate.appliedDate && <span className="candidate-date">{candidate.appliedDate}</span>}
                        </div>
                        {candidate.location && (
                          <div className="candidate-location-row">
                            <IconMapPin size={13} /> {candidate.location}
                          </div>
                        )}
                        {skills.length > 0 && (
                          <div className="skills-mini-list">
                            {skills.slice(0, 3).map(skill => (
                              <span className="skill-chip-micro" key={skill}>{skill}</span>
                            ))}
                            {skills.length > 3 && <span className="more-skills">+{skills.length - 3}</span>}
                          </div>
                        )}
                        <div className="card-actions-bar" onClick={event => event.stopPropagation()}>
                          <select
                            className="stage-select-dropdown"
                            aria-label={`Move ${candidate.name || 'candidate'} to stage`}
                            value={getCandidateStage(candidate.stage)}
                            onChange={event => handleStageChange(candidate.id, event.target.value)}
                          >
                            {STAGES.map(option => (
                              <option key={option.id} value={option.id}>{option.label}</option>
                            ))}
                          </select>
                          {candidate.hasProfile === false && candidate.hasResume === false ? (
                            <span style={{fontSize: '0.72rem', color: 'var(--text-muted)', whiteSpace: 'nowrap'}}>No resume yet</span>
                          ) : (
                            <button
                              className="btn-card-email"
                              type="button"
                              aria-label={`Scan resume for ${candidate.name || 'candidate'}`}
                              title="Scan resume"
                              disabled={scanningId === candidate.id}
                              onClick={() => handleScanCandidate(candidate.id)}
                            >
                              {scanningId === candidate.id ? '...' : 'Scan'}
                            </button>
                          )}
                          <button
                            className="btn-card-email"
                            type="button"
                            aria-label={`Email ${candidate.name || 'candidate'}`}
                            title="Draft email"
                            onClick={() => onOpenEmailWithCandidate && onOpenEmailWithCandidate(candidate)}
                          >
                            <IconMail size={15} />
                          </button>
                        </div>
                      </article>
                    );
                  }) : (
                    <p className="empty-stage-placeholder">No candidates in {getStageLabel(stage.id).toLowerCase()}</p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
