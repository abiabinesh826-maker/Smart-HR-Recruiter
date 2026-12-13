import React, { useState } from 'react';
import { IconPlus, IconTrash, IconFileSearch } from './icons';
import { api, apiFetch } from '../utils/api';

export default function JobsView({ jobs = [], candidates = [], onAddJob, onDeleteJob, onSelectJobForScreening, onUpdateCandidate }) {
  const [error, setError] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [scanningId, setScanningId] = useState('');
  const [scanResults, setScanResults] = useState({});
  const [scanErrors, setScanErrors] = useState({});

  const [form, setForm] = useState({
    title: '',
    department: '',
    location: '',
    salaryRange: '',
    experience: '',
    skillsRequired: ''
  });

  const handleAdd = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    const newJobData = {
      title: form.title,
      department: form.department,
      location: form.location,
      salaryRange: form.salaryRange,
      experience: form.experience,
      skillsRequired: form.skillsRequired.split(',').map(s => s.trim()).filter(Boolean),
      description: `Opportunity for ${form.title} in ${form.department}`
    };

    try {
      const res = await apiFetch('/jobs', {
        method: 'POST',
        body: JSON.stringify(newJobData)
      });
      if (!res.ok) {
        throw new Error('Failed to save job');
      }
      const data = await res.json();
      const savedJob = data.job;

      if (onAddJob) onAddJob(savedJob);

      setForm({ title: '', department: '', location: '', salaryRange: '', experience: '', skillsRequired: '' });
      setShowAdd(false);
    } catch {
      setError('Could not save job to server. Saved locally.');
      
      const fallbackJob = {
        id: `job-${Date.now()}`,
        ...newJobData,
        applicants: 0,
        status: 'Active'
      };

      if (onAddJob) onAddJob(fallbackJob);

      setForm({ title: '', department: '', location: '', salaryRange: '', experience: '', skillsRequired: '' });
      setShowAdd(false);
    } finally {
      setSubmitting(false);
    }
  };

  
  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this job?')) {
      return;
    }

    try {
      await apiFetch(`/jobs/${id}`, {
        method: 'DELETE'
      });
    } catch {
      console.log('Server delete failed, deleting locally');
    }

    if (onDeleteJob) onDeleteJob(id);
  };

  const handleScanCandidate = async (candidateId) => {
    setScanningId(candidateId);
    setScanErrors(prev => ({ ...prev, [candidateId]: '' }));
    try {
      const result = await api.ai.screenCandidate(candidateId);
      if (result.analysis) {
        setScanResults(prev => ({ ...prev, [candidateId]: result.analysis }));
      }
      if (result.candidate && onUpdateCandidate) {
        onUpdateCandidate(result.candidate);
      }
    } catch (err) {
      setScanErrors(prev => ({
        ...prev,
        [candidateId]: err.message || 'Could not scan candidate resume.'
      }));
    } finally {
      setScanningId('');
    }
  };

  return (
    <div className="view-container">
      <div className="view-header">
        <div>
          <h1 className="view-title">Job Requisitions</h1>
          <p className="view-sub">{jobs.length} active positions open for applications</p>
        </div>
        <button className="btn-add-job" onClick={() => setShowAdd(!showAdd)}>
          <IconPlus size={16}/> Add Requisition
        </button>
      </div>

      
      {error && (
        <div style={{ padding: '8px 12px', marginBottom: '16px', background: '#fee2e2', color: '#b91c1c', borderRadius: '6px', fontSize: '0.85rem' }}>
          {error}
        </div>
      )}

      {showAdd && (
        <form className="add-job-form" onSubmit={handleAdd}>
          <h3>New Job Requisition</h3>
          <div className="form-grid-2">
            {[['title','Job Title'],['department','Department'],['location','Location'],
              ['salaryRange','Salary Range'],['experience','Experience Required'],
              ['skillsRequired','Required Skills (comma-separated)']].map(([k,l]) => (
              <div key={k} className={k === 'skillsRequired' ? 'span-2' : ''}>
                <label className="form-label">{l}</label>
                <input className="form-input" required value={form[k]} onChange={e => setForm({...form, [k]: e.target.value})} placeholder={l}/>
              </div>
            ))}
          </div>
          <div className="form-actions">
            <button type="submit" className="btn-primary-sm" disabled={submitting}>
              {submitting ? 'Posting...' : 'Post Job'}
            </button>
            <button type="button" className="btn-ghost-sm" onClick={() => setShowAdd(false)}>Cancel</button>
          </div>
        </form>
      )}

        <div className="jobs-grid">
          {jobs.map(job => (
            <div className="job-card" key={job.id}>
              <div className="job-card-top">
                <div>
                  <h3 className="job-title">{job.title}</h3>
                  <span className="job-dept">{job.department} • {job.location}</span>
                </div>
                <span className={`job-status-badge ${job.status === 'Active' ? 'active' : 'closed'}`}>
                  {job.status}
                </span>
              </div>
              <div className="job-salary">{job.salaryRange}</div>
              <div className="job-skills">
                {job.skillsRequired?.slice(0, 4).map(s => (
                  <span key={s} className="skill-tag">{s}</span>
                ))}
                {job.skillsRequired?.length > 4 && <span className="skill-tag more">+{job.skillsRequired.length - 4}</span>}
              </div>
              <div className="job-card-footer">
                <span className="job-meta">{job.applicants || 0} applicants • {job.experience}</span>
                <div className="job-actions">
                  <button
                    className="btn-job-screen"
                    onClick={() => onSelectJobForScreening && onSelectJobForScreening(job.id)}
                  >
                    <IconFileSearch size={13}/> Screen
                  </button>
                  <button className="btn-job-delete" onClick={() => handleDelete(job.id)}>
                    <IconTrash size={13}/>
                  </button>
                </div>
              </div>

              {(() => {
                const jobCandidates = candidates.filter(
                  c => c.targetJobId === job.id || (c.role || '').toLowerCase() === (job.title || '').toLowerCase()
                );
                if (!jobCandidates.length) return null;
                return (
                  <div style={{marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 8}}>
                    <span style={{fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase'}}>
                      Candidates ({jobCandidates.length})
                    </span>
                    {jobCandidates.map(cand => {
                      const scanRes = scanResults[cand.id];
                      const scanErr = scanErrors[cand.id];
                      const noResumeYet = cand.hasProfile === false && cand.hasResume === false;
                      const isNotScanned = !cand.matchScore && !(cand.matchDetails?.matchedSkills?.length) && !(cand.matchDetails?.missingSkills?.length);
                      return (
                        <div key={cand.id} style={{background: 'rgba(15, 23, 42, 0.45)', border: '1px solid var(--border-subtle)', borderRadius: 8, padding: '8px 10px'}}>
                          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8}}>
                            <div style={{minWidth: 0}}>
                              <div style={{fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-main)'}}>{cand.name}</div>
                              <div style={{fontSize: '0.74rem', color: 'var(--text-muted)'}}>
                                {isNotScanned ? 'Not scanned yet' : `${cand.matchScore ?? 0}% match`} • {(cand.stage || 'applied').replace('_', ' ')}
                              </div>
                            </div>
                            {noResumeYet ? (
                              <span style={{fontSize: '0.74rem', color: 'var(--text-muted)', flexShrink: 0}}>No resume yet</span>
                            ) : (
                              <button
                                type="button"
                                className="btn-ghost-sm"
                                disabled={scanningId === cand.id}
                                onClick={() => handleScanCandidate(cand.id)}
                                style={{fontSize: '0.74rem', padding: '4px 8px', display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0}}
                              >
                                {scanningId === cand.id ? 'Scanning...' : 'Scan resume'}
                              </button>
                            )}
                          </div>
                          {scanErr && (
                            <div style={{fontSize: '0.74rem', color: '#fca5a5', marginTop: 4}}>{scanErr}</div>
                          )}
                          {scanRes && (
                            <div style={{fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 6, display: 'flex', flexDirection: 'column', gap: 2}}>
                              <div><strong style={{color: '#34d399'}}>{scanRes.matchScore}% Match</strong> — {scanRes.summary}</div>
                              <div>Matched: {(scanRes.matchedSkills || []).join(', ') || 'None'}</div>
                              <div>Missing: {(scanRes.missingSkills || []).join(', ') || 'None'}</div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          ))}
        </div>
    </div>
  );
}
