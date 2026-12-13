import React, { useState } from 'react';
import { IconSend } from './icons';
import { api } from '../utils/api';

// Render **bold**, line breaks, and numbered lines safely into React elements
function renderInlineBold(line) {
  const parts = String(line).split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function renderFormattedText(text) {
  const lines = String(text || '').split('\n');
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    const isNumbered = /^\d+\.\s+/.test(trimmed);
    if (!trimmed) {
      return <div key={idx} style={{ height: 6 }} />;
    }
    return (
      <div
        key={idx}
        style={{
          marginTop: idx === 0 ? 0 : 2,
          paddingLeft: isNumbered ? 6 : 0
        }}
      >
        {renderInlineBold(line)}
      </div>
    );
  });
}

export default function RecruiterCopilot({ candidates, jobs, onSelectCandidate }) {
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: `Hello! I am your SmartHR Recruiter Copilot. I can analyze your candidate pipeline, recommend top matches for requisitions, draft job descriptions, or identify skill gaps. What would you like to explore?`
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const userMsg = inputText.trim();
    setMessages(prev => [...prev, { sender: 'user', text: userMsg }]);
    setInputText('');
    setIsTyping(true);

    try {
      const serverReply = await api.ai.copilotChat(userMsg);
      if (serverReply) {
        setMessages(prev => [...prev, { sender: 'ai', text: serverReply }]);
        setIsTyping(false);
        return;
      }
    } catch {
      // Backend offline, fallback below
    }

    setTimeout(() => {
      let reply = '';
      const lower = userMsg.toLowerCase();

      if (lower.includes('top') || lower.includes('best') || lower.includes('candidate')) {
        const top = [...candidates].sort((a,b) => (b.matchScore || 0) - (a.matchScore || 0))[0];
        reply = `Based on our rule-based ATS screening, **${top?.name}** is your highest-scoring candidate with a **${top?.matchScore}% match** for **${top?.role}**. They exhibit strong proficiency in ${(top?.matchDetails?.matchedSkills || []).slice(0, 3).join(', ')}.`;
      } else if (lower.includes('job') || lower.includes('role') || lower.includes('opening')) {
        reply = `You currently have **${jobs.length} active requisitions**, with the highest applicant volume on **${jobs[0]?.title}** (${jobs[0]?.applicants || 18} applicants).`;
      } else if (lower.includes('interview') || lower.includes('question')) {
        reply = `I recommend structured STAR behavioral questions for system design and architecture. You can generate custom role rubrics under the **AI Interview Kits** tab!`;
      } else {
        reply = `I analyzed your talent pool across ${candidates.length} candidates and ${jobs.length} requisitions. Would you like me to identify candidates ready for an offer, or run a skills gap analysis?`;
      }

      setMessages(prev => [...prev, { sender: 'ai', text: reply }]);
      setIsTyping(false);
    }, 400);
  };

  const handleQuickPrompt = (prompt) => {
    setInputText(prompt);
  };

  return (
    <div className="view-container">
      <div className="view-header">
        <div>
          <h1 className="view-title">Recruiter AI Copilot</h1>
          <p className="view-sub">Instant conversational intelligence across all jobs, candidates, and pipeline metrics.</p>
        </div>
      </div>

      <div className="copilot-grid">
        {/* Chat Window */}
        <div className="user-section-panel copilot-chat-panel" style={{height: 540, display: 'flex', flexDirection: 'column'}}>
          <div className="section-title-row">
            <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
              <h2>SmartHR Copilot Assistant</h2>
            </div>
            <span className="badge-class" style={{background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', borderColor: 'rgba(16, 185, 129, 0.35)'}}>Active</span>
          </div>

          <div style={{flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12, padding: '12px 0'}}>
            {messages.map((m, idx) => (
              <div 
                key={idx} 
                style={{
                  display: 'flex',
                  justifyContent: m.sender === 'user' ? 'flex-end' : 'flex-start',
                  gap: 8
                }}
              >
                {m.sender === 'ai' && (
                  <div className="copilot-bot-avatar">C</div>
                )}
                <div 
                  style={{
                    maxWidth: '75%',
                    padding: '10px 14px',
                    borderRadius: 14,
                    fontSize: '0.88rem',
                    lineHeight: 1.45,
                    background: m.sender === 'user' ? '#0284c7' : '#0b1120',
                    border: m.sender === 'user' ? 'none' : '1px solid #1e293b',
                    color: m.sender === 'user' ? '#ffffff' : 'var(--text-main)',
                    whiteSpace: 'pre-line'
                  }}
                >
                  {renderFormattedText(m.text)}
                </div>
              </div>
            ))}
            {isTyping && (
              <div style={{display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: '0.8rem'}}>
                Copilot is formulating insights...
              </div>
            )}
          </div>

          {/* Quick suggestions */}
          <div style={{display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 8}}>
            {[
              'Who is the best match for Machine Learning Engineer?',
              'Show candidates in screen stage',
              'Who applied for Senior Full Stack Engineer?',
              'How many open jobs are there?'
            ].map((p, i) => (
              <button 
                key={i} 
                className="skill-chip-small" 
                style={{cursor: 'pointer', whiteSpace: 'nowrap'}}
                onClick={() => handleQuickPrompt(p)}
              >
                {p}
              </button>
            ))}
          </div>

          {/* Input bar */}
          <form onSubmit={handleSend} style={{display: 'flex', gap: 8, marginTop: 4}}>
            <input
              className="form-input"
              placeholder="Ask Copilot anything about your candidates, jobs, or pipeline..."
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              style={{flex: 1}}
            />
            <button type="submit" className="btn-primary-sm" style={{padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 6}}>
              <IconSend size={15}/> Send
            </button>
          </form>
        </div>

        {/* Right Sidebar: Context Candidates */}
        <div className="user-section-panel copilot-context-panel" style={{height: 540}}>
          <div className="section-title-row">
            <h2>Candidate Pool Context</h2>
            <span className="badge-count">{candidates.length} Profiles</span>
          </div>

          <p style={{fontSize: '0.78rem', color: 'var(--text-muted)'}}>
            Click any candidate to inspect their match profile or view their application details.
          </p>

          <div className="copilot-context-list">
            {candidates.map(c => (
              <div 
                key={c.id} 
                className="applied-card copilot-context-card" 
                onClick={() => onSelectCandidate && onSelectCandidate(c)}
              >
                <div className="copilot-context-row">
                  <strong className="copilot-context-name">{c.name}</strong>
                  <span className="badge-match-score copilot-match-pill">
                    {(!c.matchScore && !(c.matchDetails?.matchedSkills?.length) && !(c.matchDetails?.missingSkills?.length))
                      ? 'Not scanned yet'
                      : `${c.matchScore ?? 0}% Match`}
                  </span>
                </div>
                <div className="copilot-context-meta">
                  {c.role} • {c.location}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
