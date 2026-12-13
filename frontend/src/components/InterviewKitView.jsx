import React, { useState, useEffect } from 'react';
import { api } from '../utils/api';

const SAMPLE_QUESTION_BANKS = {
  'job-1': [
    { category: 'Architecture & System Design', q: 'How would you architect a real-time collaborative dashboard handling 50k concurrent websockets?', rubric: 'Looks for horizontal scaling, Redis PubSub, message queuing, and state synchronization.' },
    { category: 'Frontend Engineering (React)', q: 'Explain how you identify and fix unnecessary re-renders in a deep React component tree.', rubric: 'Mentions React Profiler, memoization strategies, state colocation, and compiler optimizations.' },
    { category: 'Backend & Database (Node/Postgres)', q: 'How do you design database indices for time-series audit logs without impacting write latency?', rubric: 'BRIN indices, partitioning, write buffers, and background archival.' }
  ],
  'job-2': [
    { category: 'MLOps & LLM Deployment', q: 'How do you mitigate hallucinations and maintain low latency in RAG pipelines?', rubric: 'Semantic chunking, re-ranking models, hybrid vector search, and token streaming.' },
    { category: 'Model Evaluation', q: 'What metrics do you use to evaluate resume-to-job semantic embeddings beyond cosine similarity?', rubric: 'NDCG, Mean Reciprocal Rank (MRR), and human validation benchmarks.' }
  ]
};

const DEFAULT_QUESTIONS = [
  { category: 'Core Competency', q: 'Walk us through the most technically challenging bug you solved in production.', rubric: 'Systematic debugging, root cause analysis, telemetry, and regression testing.' },
  { category: 'Leadership & Collaboration', q: 'Describe a situation where you had a major architectural disagreement with a team member.', rubric: 'Objectivity, RFC culture, data-driven decisions, and empathy.' },
  { category: 'Culture & Pace', q: 'How do you balance shipping fast vs maintaining code quality and automated testing?', rubric: 'Iterative delivery, test coverage pragmatism, and tech debt tracking.' }
];

export default function InterviewKitView({ jobs, preselectedJobId }) {
  const [selectedJobId, setSelectedJobId] = useState(preselectedJobId || (jobs[0]?.id || ''));
  const [notes, setNotes] = useState('');
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [aiQuestions, setAiQuestions] = useState(null);
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [scorecardMsg, setScorecardMsg] = useState('');
  const [scorecardError, setScorecardError] = useState('');

  const selectedJob = jobs.find(j => j.id === selectedJobId) || jobs[0];

  // Save interview kit generation to history (backend + localStorage fallback)
  const saveKitHistory = (jobTitle, count) => {
    api.history.create({
      id: `hist-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      jobTitle: `${jobTitle || 'Role'} (Interview Kit)`,
      files: count,
      details: `Generated ${count} interview questions`
    });
  };

  // load questions from backend AI API
  const fetchQuestions = async (shouldSaveHistory = false) => {
    if (!selectedJobId) return;
    setIsLoadingAi(true);
    try {
      const generated = await api.ai.generateQuestions(selectedJobId);
      if (generated && generated.length > 0) {
        setAiQuestions(generated);
        if (shouldSaveHistory) {
          saveKitHistory(selectedJob?.title, generated.length);
        }
        return;
      }
    } catch {
      console.warn('Backend interview questions offline, using local fallback');
    } finally {
      setIsLoadingAi(false);
    }
    // fallback if offline
    const fallbackQuestions = SAMPLE_QUESTION_BANKS[selectedJobId] || DEFAULT_QUESTIONS;
    setAiQuestions(fallbackQuestions);
    if (shouldSaveHistory) {
      saveKitHistory(selectedJob?.title, fallbackQuestions.length);
    }
  };

  useEffect(() => {
    fetchQuestions(false);
  }, [selectedJobId]);

  const questions = aiQuestions || (selectedJobId && SAMPLE_QUESTION_BANKS[selectedJobId]) || DEFAULT_QUESTIONS;

  const handleCopyQuestion = (text, idx) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 2000);
    }
  };

  const handleSaveScorecard = async () => {
    setScorecardMsg('');
    setScorecardError('');
    if (!notes.trim()) {
      setScorecardError('Write some notes first');
      return;
    }
    await api.history.create({
      id: `hist-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      jobTitle: `${selectedJob?.title || 'Role'} (Scorecard)`,
      files: 1,
      details: notes.trim()
    });
    setScorecardMsg('Scorecard saved');
    setTimeout(() => setScorecardMsg(''), 2500);
  };

  return (
    <div className="view-container">
      <div className="view-header">
        <div>
          <h1 className="view-title">AI Interview Kits & Rubrics</h1>
          <p className="view-sub">Structured, competency-based interview questions tailored to each active requisition.</p>
        </div>
        <div className="role-selector-wrap" style={{display: 'flex', alignItems: 'flex-end', gap: 10}}>
          <div>
            <label className="form-label" style={{marginBottom: 4}}>Target Role:</label>
            <select 
              className="form-input" 
              value={selectedJobId} 
              onChange={e => setSelectedJobId(e.target.value)}
              style={{minWidth: 240}}
            >
              {jobs.map(j => (
                <option key={j.id} value={j.id}>{j.title} ({j.department})</option>
              ))}
            </select>
          </div>
          <button 
            type="button" 
            className="btn-primary-sm" 
            onClick={() => fetchQuestions(true)} 
            disabled={isLoadingAi}
            style={{padding: '8px 14px'}}
          >
            {isLoadingAi ? 'Generating...' : 'Generate Questions'}
          </button>
        </div>
      </div>

      <div className="dash-hero" style={{marginBottom: 24}}>
        <div>
          <div className="dash-hero-tag">
            {isLoadingAi ? 'Generating Custom STAR Rubrics...' : 'STAR Interview Generator Active'}
          </div>
          <h2 style={{fontSize: '1.25rem', fontWeight: 800, marginTop: 6}}>
            Structured Kit for {selectedJob?.title || 'Selected Role'}
          </h2>
          <p className="dash-hero-sub">
            Evaluates candidates against verified requirements: {selectedJob?.skillsRequired?.join(', ') || 'Core engineering skills'}.
          </p>
        </div>
      </div>

      <div className="user-sections-grid" style={{gridTemplateColumns: '1.4fr 1fr'}}>
        {/* Left Column: Questions List */}
        <div className="user-section-panel">
          <div className="section-title-row">
            <h2>Competency Questions</h2>
            <span className="badge-count">{questions.length} Rubrics</span>
          </div>

          <div style={{display: 'flex', flexDirection: 'column', gap: 14}}>
            {questions.map((q, idx) => (
              <div key={idx} className="applied-card" style={{borderLeft: '4px solid #0284c7'}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6}}>
                  <span className="badge-class">{q.category}</span>
                  <button 
                    className="btn-ghost-sm" 
                    onClick={() => handleCopyQuestion(q.q, idx)}
                    style={{fontSize: '0.75rem', padding: '3px 8px'}}
                  >
                    {copiedIdx === idx ? '✓ Copied' : 'Copy'}
                  </button>
                </div>
                <div style={{fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: 8}}>
                  {q.q}
                </div>
                <div style={{fontSize: '0.8rem', color: 'var(--text-muted)', background: '#0b1120', border: '1px solid #1e293b', padding: '8px 10px', borderRadius: 6}}>
                  <strong style={{color: '#0284c7'}}>Evaluation Rubric: </strong>
                  {q.rubric}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Live Interview Notes */}
        <div className="user-section-panel">
          <div className="section-title-row">
            <h2>Interviewer Scorecard</h2>
            <span className="badge-count">Live</span>
          </div>

          <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
            <p style={{fontSize: '0.82rem', color: 'var(--text-muted)'}}>
              Record structured observations, STAR responses, and key indicators during the interview.
            </p>
            <textarea
              className="form-input"
              rows={10}
              placeholder="Type candidate responses, strengths, gaps, and STAR observations here..."
              value={notes}
              onChange={e => setNotes(e.target.value)}
              style={{resize: 'vertical', width: '100%', fontFamily: 'inherit'}}
            />
            <div style={{display: 'flex', gap: 8, justifyContent: 'flex-end', alignItems: 'center'}}>
              {scorecardError && <span style={{fontSize: '0.8rem', color: '#fca5a5', marginRight: 'auto'}}>{scorecardError}</span>}
              {scorecardMsg && <span style={{fontSize: '0.8rem', color: '#34d399', marginRight: 'auto'}}>{scorecardMsg}</span>}
              <button className="btn-ghost-sm" onClick={() => { setNotes(''); setScorecardMsg(''); setScorecardError(''); }}>Clear</button>
              <button className="btn-primary-sm" onClick={handleSaveScorecard}>
                Save Scorecard
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
