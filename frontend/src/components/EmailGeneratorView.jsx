import React, { useState, useEffect } from 'react';
import { IconSparkles, IconSend } from './icons';
import { api } from '../utils/api';

export default function EmailGeneratorView({ candidates, initialRecipient }) {
  const [selectedCandId, setSelectedCandId] = useState(candidates[0]?.id || '');
  const [templateType, setTemplateType] = useState('interview_invite');
  const [customSubject, setCustomSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [dispatched, setDispatched] = useState(false);
  const [sendError, setSendError] = useState('');
  const [sendSuccess, setSendSuccess] = useState('');

  const selectedCand = candidates.find(c => c.id === selectedCandId) || candidates[0];

  useEffect(() => {
    if (initialRecipient && initialRecipient.name) {
      const match = candidates.find(c => c.name.toLowerCase() === initialRecipient.name.toLowerCase());
      if (match) setSelectedCandId(match.id);
    }
  }, [initialRecipient, candidates]);

  // generate email via backend AI API with fallback
  useEffect(() => {
    let mounted = true;
    async function loadEmail() {
      const candName = selectedCand?.name || initialRecipient?.name || 'Candidate';
      const roleName = selectedCand?.role || initialRecipient?.role || 'Software Engineer';

      try {
        const res = await api.ai.generateEmail(templateType, selectedCand?.id, selectedCand?.targetJobId);
        if (mounted && res && res.subject && res.body) {
          setCustomSubject(res.subject);
          setEmailBody(res.body);
          return;
        }
      } catch {
        console.warn('Backend email draft offline, using local template');
      }

      // fallback template
      if (mounted) {
        if (templateType === 'interview_invite') {
          setCustomSubject(`Invitation to Interview: ${roleName} at SmartHR`);
          setEmailBody(`Hi ${candName},\n\nWe were very impressed by your background and your strong alignment with our ${roleName} requisition.\n\nOur hiring team would love to invite you for a 45-minute technical conversation to discuss your recent architectural projects and share more about what we're building.\n\nPlease let us know if any of the following slots work for you:\n• Tuesday, 2:00 PM - 2:45 PM IST\n• Wednesday, 11:00 AM - 11:45 AM IST\n• Thursday, 3:30 PM - 4:15 PM IST\n\nLooking forward to speaking with you!\n\nBest regards,\nSmartHR Talent Acquisition Team`);
        } else if (templateType === 'offer_letter') {
          setCustomSubject(`Offer of Employment: ${roleName} at SmartHR`);
          setEmailBody(`Dear ${candName},\n\nOn behalf of the entire team at SmartHR, we are thrilled to extend an official offer of employment for the position of ${roleName}!\n\nThroughout our interview loops, our engineering leaders were exceptionally impressed by your problem-solving depth and collaborative mindset.\n\nKey Offer Details:\n• Position: ${roleName}\n• Location: Remote (India)\n• Compensation & Benefits: Competitive LPA package with health coverage\n\nPlease find the detailed offer letter attached. We look forward to welcoming you aboard!\n\nWarm regards,\nKarthik Raja\nLead Talent Partner, SmartHR`);
        } else {
          setCustomSubject(`Update regarding your application for ${roleName} at SmartHR`);
          setEmailBody(`Hi ${candName},\n\nThank you for taking the time to share your background with us for the ${roleName} role.\n\nOur AI screening and engineering team reviewed your profile thoroughly. While we are moving forward with candidates whose experience more closely mirrors our immediate needs, we were impressed by your skills and would love to stay in touch for future openings.\n\nWe wish you the very best in your search!\n\nSincerely,\nSmartHR Recruiting Team`);
        }
      }
    }

    loadEmail();
    return () => { mounted = false; };
  }, [selectedCand, templateType, initialRecipient]);

  const handleSend = async (e) => {
    e.preventDefault();
    setSendError('');
    setSendSuccess('');

    const recipient = (selectedCand?.email || '').trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!recipient || !emailRegex.test(recipient)) {
      setSendError('A valid recipient email address is required before sending.');
      return;
    }

    const confirmed = window.confirm(`Send this email to ${recipient}?`);
    if (!confirmed) return;

    setDispatched(true);
    try {
      await api.ai.sendEmail(
        recipient,
        customSubject,
        emailBody,
        selectedCand.id
      );
      setSendSuccess(`Email sent to ${recipient}.`);
      api.history.create({
        id: `hist-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        jobTitle: `Email sent to ${selectedCand?.name || recipient} - ${customSubject}`,
        files: 1,
        details: `To: ${recipient}`
      });
    } catch (err) {
      setSendError(err.message || 'Failed to send email.');
    } finally {
      setDispatched(false);
    }
  };

  return (
    <div className="view-container">
      <div className="view-header">
        <div>
          <h1 className="view-title">AI Candidate Outreach Hub</h1>
          <p className="view-sub">Generate personalized outreach, interview invites, and offer letters in seconds.</p>
        </div>
      </div>

      <div className="user-sections-grid" style={{gridTemplateColumns: '1fr 1.6fr'}}>
        {/* Left: Settings */}
        <div className="user-section-panel">
          <div className="section-title-row">
            <h2>Outreach Configuration</h2>
          </div>

          <div style={{display: 'flex', flexDirection: 'column', gap: 14}}>
            <div>
              <label className="form-label" style={{marginBottom: 4}}>Recipient Candidate:</label>
              <select 
                className="form-input" 
                value={selectedCandId} 
                onChange={e => setSelectedCandId(e.target.value)}
              >
                {candidates.map(c => (
                  <option key={c.id} value={c.id}>{c.name} — {c.role} ({c.matchScore}% Match)</option>
                ))}
              </select>
              <div style={{fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4}}>
                Email: <strong style={{color: selectedCand?.email ? 'var(--text-main)' : '#ef4444'}}>{selectedCand?.email || 'No email specified'}</strong>
              </div>
            </div>

            <div>
              <label className="form-label" style={{marginBottom: 6}}>Email Template:</label>
              <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
                {[
                  { id: 'interview_invite', label: '📅 Technical Interview Invitation' },
                  { id: 'offer_letter', label: '🎉 Official Offer Letter' },
                  { id: 'polite_decline', label: '✉️ Respectful Pipeline Update' }
                ].map(t => (
                  <label 
                    key={t.id} 
                    className="auth-role-chip" 
                    style={{
                      cursor: 'pointer',
                      border: templateType === t.id ? '2px solid #0284c7' : '1px solid var(--border-subtle)',
                      background: templateType === t.id ? 'rgba(2,132,199,0.08)' : 'transparent',
                      padding: '8px 12px'
                    }}
                  >
                    <input 
                      type="radio" 
                      name="emailTemplate" 
                      checked={templateType === t.id} 
                      onChange={() => setTemplateType(t.id)} 
                      style={{display: 'none'}}
                    />
                    <span style={{fontSize: '0.85rem', fontWeight: 600}}>{t.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div style={{background: 'rgba(2,132,199,0.05)', padding: '12px', borderRadius: 8, border: '1px solid rgba(2,132,199,0.2)'}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 6, color: '#0284c7', fontWeight: 700, fontSize: '0.82rem', marginBottom: 4}}>
                <IconSparkles size={14}/> Candidate Insights
              </div>
              <p style={{fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0}}>
                Top skills: {selectedCand?.matchDetails?.matchedSkills?.slice(0, 3).join(', ') || 'React, Node.js'}.
                Current stage: <strong style={{color: 'var(--text-main)'}}>{selectedCand?.stage}</strong>.
              </p>
            </div>
          </div>
        </div>

        {/* Right: Preview & Send */}
        <div className="user-section-panel">
          <div className="section-title-row">
            <h2>Personalized Email Draft</h2>
            <span className="badge-count">AI Formatted</span>
          </div>

          <form onSubmit={handleSend} style={{display: 'flex', flexDirection: 'column', gap: 12}}>
            {sendError && <div className="auth-alert error" role="alert" style={{marginBottom: 0}}>{sendError}</div>}
            {sendSuccess && <div className="auth-alert success" role="status" style={{marginBottom: 0}}>{sendSuccess}</div>}
            <div>
              <label className="form-label" style={{marginBottom: 4}}>Subject Line:</label>
              <input
                className="form-input"
                value={customSubject}
                onChange={e => setCustomSubject(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="form-label" style={{marginBottom: 4}}>Message Body:</label>
              <textarea
                className="form-input"
                rows={12}
                value={emailBody}
                onChange={e => setEmailBody(e.target.value)}
                required
                style={{resize: 'vertical', width: '100%', fontFamily: 'inherit', lineHeight: 1.5}}
              />
            </div>

            <div style={{display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6}}>
              <button 
                type="submit" 
                className="btn-primary-sm" 
                style={{padding: '8px 20px', display: 'flex', alignItems: 'center', gap: 6}}
                disabled={dispatched}
              >
                <IconSend size={15}/>
                <span>{dispatched ? 'Dispatching...' : 'Send to Candidate'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
