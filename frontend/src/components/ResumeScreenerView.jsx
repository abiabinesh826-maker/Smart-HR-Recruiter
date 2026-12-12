import React, { useEffect, useMemo, useRef, useState } from 'react';
import { IconCheckCircle, IconFileSearch, IconSparkles } from './icons';
import { api } from '../utils/api';

const SAMPLE_RESUME = `Meena Sundaram
meena.sundaram@example.com
Senior software engineer with 6 years of experience building web applications.
Skills: React, Node.js, TypeScript, PostgreSQL, AWS, Docker.
Led a team delivering reliable cloud services and customer-facing products.`;

const normalize = (value) => value.trim().toLowerCase();

export default function ResumeScreenerView({
  jobs,
  candidates = [],
  preselectedJobId,
  onAddCandidate,
  onAddCandidateToPipeline,
  onUpdateCandidate,
  onNavigateTab,
  onNavigateToInterview,
  onNavigateToEmail
}) {
  const activeJobs = useMemo(
    () => jobs.filter(job => job.status === 'Active'),
    [jobs]
  );
  const [selectedJobId, setSelectedJobId] = useState(() => {
    if (activeJobs.some(job => job.id === preselectedJobId)) return preselectedJobId;
    return activeJobs[0]?.id || '';
  });
  const [resumeText, setResumeText] = useState('');
  const [candidateName, setCandidateName] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState('');
  const [addedToPipeline, setAddedToPipeline] = useState(false);
  const [selectedExistingId, setSelectedExistingId] = useState('');
  const [loadingExisting, setLoadingExisting] = useState(false);
  const fileInputRef = useRef(null);
  const selectedJob = activeJobs.find(job => job.id === selectedJobId);
  const selectedJobSkills = (selectedJob?.skillsRequired || []).filter(skill => skill.trim());
  const jobCandidates = useMemo(
    () => candidates.filter(c => c.targetJobId === selectedJobId),
    [candidates, selectedJobId]
  );

  useEffect(() => {
    if (activeJobs.some(job => job.id === preselectedJobId)) {
      setSelectedJobId(preselectedJobId);
      setAnalysis(null);
      setAddedToPipeline(false);
    }
  }, [preselectedJobId, activeJobs]);

  const handleResumeChange = (value) => {
    setResumeText(value);
    setAnalysis(null);
    setAddedToPipeline(false);
    setError('');
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const lowerName = file.name.toLowerCase();
    const isSupported = lowerName.endsWith('.txt') || lowerName.endsWith('.pdf') || lowerName.endsWith('.docx');
    if (!isSupported) {
      setError('Upload a PDF, DOCX, or TXT resume.');
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('The resume file must be smaller than 5 MB.');
      event.target.value = '';
      return;
    }
    setError('');
    try {
      let text = '';
      if (lowerName.endsWith('.txt')) {
        text = await file.text();
      } else {
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error('Could not read the selected file.'));
          reader.readAsDataURL(file);
        });
        const extracted = await api.ai.extractResumeText({
          name: file.name,
          type: file.type,
          data: dataUrl
        });
        text = extracted.text || '';
      }
      handleResumeChange(text);
      setFileName(file.name);
      const extractedEmail = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0];
      if (extractedEmail) setCandidateEmail(extractedEmail);
      const firstLine = text.split(/\r?\n/).map(line => line.trim()).find(Boolean);
      if (firstLine && !firstLine.includes('@') && firstLine.length < 80) {
        setCandidateName(firstLine);
      }
    } catch (readError) {
      console.error('Unable to read the selected resume:', readError);
      setError(readError.message || 'Could not read the selected file. Please try another resume.');
    }
  };

  const handleSelectExistingCandidate = async (candidateId) => {
    setSelectedExistingId(candidateId);
    setError('');
    if (!candidateId) return;
    const cand = jobCandidates.find(c => c.id === candidateId);
    if (!cand) return;
    setCandidateName(cand.name || '');
    setCandidateEmail(cand.email || '');
    setLoadingExisting(true);
    try {
      const result = await api.ai.screenCandidate(cand.id);
      if (result.analysis) {
        const aiResult = result.analysis;
        setAnalysis({
          id: cand.id,
          name: aiResult.candidateName || cand.name,
          email: aiResult.candidateEmail || cand.email,
          role: selectedJob?.title || cand.role,
          location: cand.location || 'Remote',
          stage: cand.stage || 'screen',
          targetJobId: selectedJobId,
          matchScore: aiResult.matchScore,
          experience: aiResult.experience || cand.experience || 'Not specified',
          education: cand.education || '',
          notes: cand.notes || '',
          appliedDate: cand.appliedDate || new Date().toISOString().slice(0, 10),
          matchDetails: {
            matchedSkills: aiResult.matchedSkills || [],
            missingSkills: aiResult.missingSkills || [],
            summary: aiResult.summary || `${aiResult.scoreLabel}.`
          }
        });
        setAddedToPipeline(true);
      }
      if (result.candidate && onUpdateCandidate) {
        onUpdateCandidate(result.candidate);
      }
    } catch (err) {
      setError(err.message || 'Could not screen the selected candidate.');
    } finally {
      setLoadingExisting(false);
    }
  };

  const handleAnalyze = async (event) => {
    event.preventDefault();
    setError('');
    if (!selectedJob) {
      setError('There are no active jobs to screen candidates against.');
      return;
    }
    if (!resumeText.trim()) {
      setError('Paste resume text or upload a .txt file before screening.');
      return;
    }
    const requiredSkills = selectedJobSkills;
    if (!requiredSkills.length) {
      setError('The selected job has no required skills to compare against.');
      return;
    }

    // Save one small screening record to history (backend + localStorage fallback)
    const saveHistoryEntry = (jobTitle, screenedName, matchScore) => {
      api.history.create({
        id: `hist-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        jobTitle,
        files: 1,
        details: `${screenedName || 'Candidate'} - ${matchScore}% match`
      });
    };

    // Try Backend AI Agent first
    try {
      const aiResult = await api.ai.screenResume(
        selectedJob.id,
        resumeText,
        candidateName,
        candidateEmail
      );
      if (aiResult) {
        setCandidateName(aiResult.candidateName);
        setCandidateEmail(aiResult.candidateEmail);
        setAnalysis({
          id: `cand-${Date.now()}`,
          name: aiResult.candidateName,
          email: aiResult.candidateEmail,
          role: selectedJob.title,
          location: 'Remote',
          stage: 'screen',
          targetJobId: selectedJob.id,
          matchScore: aiResult.matchScore,
          experience: aiResult.experience || 'Not specified',
          education: '',
          notes: '',
          appliedDate: new Date().toISOString().slice(0, 10),
          matchDetails: {
            matchedSkills: aiResult.matchedSkills || [],
            missingSkills: aiResult.missingSkills || [],
            summary: aiResult.summary || `${aiResult.scoreLabel}. Verified by AI Agent.`
          }
        });
        setAddedToPipeline(false);
        saveHistoryEntry(selectedJob.title, aiResult.candidateName, aiResult.matchScore);
        return;
      }
    } catch {
      // Local fallback
    }

    const resumeLower = normalize(resumeText);
    const matchedSkills = requiredSkills.filter(skill => resumeLower.includes(normalize(skill)));
    const missingSkills = requiredSkills.filter(skill => !matchedSkills.includes(skill));
    const matchScore = Math.round((matchedSkills.length / requiredSkills.length) * 100);
    const nameFromResume = resumeText.split(/\r?\n/).map(line => line.trim()).find(
      line => line && !line.includes('@') && line.length < 80
    );
    const emailFromResume = resumeText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0];
    const experience = resumeText.match(/\b\d+\+?\s+years?\b/i)?.[0] || '';
    const scoreLabel = matchScore >= 80
      ? 'Strong skills match'
      : matchScore >= 50
        ? 'Potential match'
        : 'More review needed';

    setCandidateName(previous => previous.trim() || nameFromResume || 'New Candidate');
    setCandidateEmail(previous => previous.trim() || emailFromResume || '');
    const resolvedName = candidateName.trim() || nameFromResume || 'New Candidate';
    setAnalysis({
      id: `cand-${Date.now()}`,
      name: resolvedName,
      email: candidateEmail.trim() || emailFromResume || '',
      role: selectedJob.title,
      location: 'Not specified',
      stage: 'screen',
      targetJobId: selectedJob.id,
      matchScore,
      experience: experience || 'Not specified',
      education: '',
      notes: '',
      appliedDate: new Date().toISOString().slice(0, 10),
      matchDetails: {
        matchedSkills,
        missingSkills,
        summary: `${scoreLabel}. This score compares required job skills with keywords found in the resume text.`
      }
    });
    setAddedToPipeline(false);
    saveHistoryEntry(selectedJob.title, resolvedName, matchScore);
  };

  const handleAddCandidate = () => {
    if (!analysis || addedToPipeline) return;
    const saveCandidate = onAddCandidate || onAddCandidateToPipeline;
    if (saveCandidate) {
      saveCandidate(analysis);
    }
    setAddedToPipeline(true);
  };

  const handleGoToInterview = () => {
    if (onNavigateToInterview) {
      onNavigateToInterview(selectedJob?.id);
    } else if (onNavigateTab) {
      onNavigateTab('interviews');
    }
  };

  const handleGoToEmail = () => {
    if (onNavigateToEmail) {
      onNavigateToEmail({
        name: analysis?.name,
        role: analysis?.role,
        skills: analysis?.matchDetails?.matchedSkills?.join(', ') || 'relevant experience'
      });
    } else if (onNavigateTab) {
      onNavigateTab('emails');
    }
  };

  return (
    <div className="view-container">
      <div className="view-header">
        <div>
          <h1 className="view-title">AI Resume Screener</h1>
          <p className="view-sub">Compare resume skills with an active job's requirements.</p>
        </div>
      </div>

      <form className="screener-grid" onSubmit={handleAnalyze}>
        <section className="screener-pane">
          <label className="section-label" htmlFor="screener-job">Select a job</label>
          <select
            id="screener-job"
            className="job-selector"
            value={selectedJobId}
            onChange={event => {
              setSelectedJobId(event.target.value);
              setSelectedExistingId('');
              setAnalysis(null);
              setAddedToPipeline(false);
            }}
          >
            {!activeJobs.length && <option value="">No active jobs</option>}
            {activeJobs.map(job => <option key={job.id} value={job.id}>{job.title}</option>)}
          </select>

          {selectedJob && (
            <div className="form-group" style={{marginTop: 12}}>
              <label htmlFor="screener-existing-cand">Screen an existing candidate</label>
              <select
                id="screener-existing-cand"
                className="job-selector"
                value={selectedExistingId}
                disabled={loadingExisting}
                onChange={event => handleSelectExistingCandidate(event.target.value)}
              >
                <option value="">
                  {jobCandidates.length ? 'Select a candidate for this job...' : 'No candidates applied for this job yet'}
                </option>
                {jobCandidates.map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.email || 'no email'})</option>
                ))}
              </select>
            </div>
          )}

          {selectedJob && (
            <div className="job-required-skills-pill">
              <span className="skills-label">Required skills</span>
              <div className="skills-mini-list">
                {selectedJobSkills.length ? selectedJobSkills.map(skill => (
                  <span className="skill-chip-micro" key={skill}>{skill}</span>
                )) : <span className="none-text">No skills listed for this role.</span>}
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="candidate-name">Candidate name</label>
            <input
              id="candidate-name"
              className="form-input"
              value={candidateName}
              onChange={event => setCandidateName(event.target.value)}
              placeholder="Name (optional; extracted from resume when possible)"
            />
          </div>
          <div className="form-group">
            <label htmlFor="candidate-email">Candidate email</label>
            <input
              id="candidate-email"
              className="form-input"
              type="email"
              value={candidateEmail}
              onChange={event => setCandidateEmail(event.target.value)}
              placeholder="Email (optional)"
            />
          </div>

          <div className="label-with-samples">
            <label className="section-label" htmlFor="resume-text">Resume text</label>
            {/* Sample label and outline button on one line */}
            <div className="sample-buttons">
              <span>Try sample</span>
              <button
                type="button"
                className="btn-sample-outline"
                onClick={() => {
                  handleResumeChange(SAMPLE_RESUME);
                  setCandidateName('Meena Sundaram');
                  setCandidateEmail('meena.sundaram@example.com');
                  setFileName('');
                }}
              >
                Load sample
              </button>
            </div>
          </div>
          <textarea
            id="resume-text"
            className="resume-textarea"
            rows={12}
            value={resumeText}
            onChange={event => {
              handleResumeChange(event.target.value);
              setFileName('');
            }}
            placeholder="Paste resume text here..."
          />
          <div className="input-actions-bar">
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                hidden
                onChange={handleFileChange}
              />
              <button type="button" className="btn-file-upload" onClick={() => fileInputRef.current?.click()}>
                <IconFileSearch size={16} /> Upload resume
              </button>
              {fileName && <span className="exp-hint"> {fileName}</span>}
            </div>
            <button type="submit" className="btn-primary-action" disabled={!selectedJob}>
              <IconSparkles size={16} /> Screen resume
            </button>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
        </section>

        <section className="screener-pane" aria-live="polite">
          {analysis ? (
            <div className="analysis-results-card">
              <div className="results-hero">
                <div className={`score-radial ${analysis.matchScore >= 80 ? 'score-high' : analysis.matchScore >= 50 ? 'score-med' : 'score-low'}`}>
                  <span className="score-number">{analysis.matchScore}%</span>
                  <span className="score-text">SKILLS</span>
                </div>
                <div className="results-candidate-meta">
                  <h2 className="res-name">{analysis.name}</h2>
                  <p className="res-sub">{analysis.email || 'Email not provided'} · {selectedJob?.title}</p>
                  <p className="res-exp-badge">Experience: {analysis.experience}</p>
                  <span className={`recommendation-tag ${analysis.matchScore >= 80 ? 'rec-strong' : analysis.matchScore >= 50 ? 'rec-consider' : 'rec-unfavorable'}`}>
                    {analysis.matchDetails.summary.split('.')[0]}
                  </span>
                </div>
              </div>

              <div className="matrix-block">
                <h3 className="matrix-title">Required skills comparison</h3>
                <div className="skills-category">
                  <span className="cat-label">Found in resume</span>
                  <div className="skills-mini-list">
                    {analysis.matchDetails.matchedSkills.length ? analysis.matchDetails.matchedSkills.map(skill => (
                      <span className="skill-chip-micro chip-success" key={skill}>{skill}</span>
                    )) : <span className="none-text">No required skills found.</span>}
                  </div>
                </div>
                <div className="skills-category">
                  <span className="cat-label">Not found in resume</span>
                  <div className="skills-mini-list">
                    {analysis.matchDetails.missingSkills.length ? analysis.matchDetails.missingSkills.map(skill => (
                      <span className="skill-chip-micro chip-warning" key={skill}>{skill}</span>
                    )) : <span className="none-text">All listed required skills were found.</span>}
                  </div>
                </div>
              </div>

              <div className="ai-narrative-block">
                <h3 className="narrative-title"><IconSparkles size={15} /> Screening note</h3>
                <p className="narrative-p">{analysis.matchDetails.summary}</p>
                <p className="res-sub">This is a simple keyword comparison, not an AI evaluation. Review the full resume before making hiring decisions.</p>
              </div>

              <div className="results-actions-bar">
                {addedToPipeline ? (
                  <span className="added-success-alert"><IconCheckCircle size={17} /> Added to candidate pipeline</span>
                ) : (
                  <button type="button" className="btn-primary" onClick={handleAddCandidate}>
                    <IconCheckCircle size={16} /> Add to pipeline
                  </button>
                )}
                <button type="button" className="btn-secondary" onClick={handleGoToInterview}>
                  Create interview kit
                </button>
                <button type="button" className="btn-secondary" onClick={handleGoToEmail}>
                  Draft email
                </button>
              </div>
            </div>
          ) : (
            <div className="empty-analysis-state">
              <div className="empty-icon-wrap"><IconFileSearch size={34} /></div>
              <h3>Ready to screen</h3>
              <p>Choose an active job, paste a resume, and compare its required skills. Screening is performed locally using keyword matching.</p>
            </div>
          )}
        </section>
      </form>
    </div>
  );
}
