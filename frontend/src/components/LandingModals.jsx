import React, { useEffect, useState } from 'react';
import { IconBookOpen, IconCheckCircle, IconX } from './icons';

const modalContent = {
  Class: {
    title: 'SmartHR Classes',
    lead: 'Learn how to get the most from the SmartHR talent platform.',
    body: (
      <div className="class-cards-list">
        <article className="class-card">
          <span className="badge-class">Getting started</span>
          <h4>AI Resume Screening</h4>
          <p>Learn how to review candidate profiles and compare skills against open roles.</p>
          <span className="class-meta">Resume analysis · Candidate matching</span>
        </article>
        <article className="class-card">
          <span className="badge-class">Recruiter tools</span>
          <h4>Hiring Pipeline</h4>
          <p>Organize candidates, follow interview progress, and keep your hiring team aligned.</p>
          <span className="class-meta">Pipeline · Interview planning</span>
        </article>
        <article className="class-card">
          <span className="badge-class">For candidates</span>
          <h4>Candidate Portal</h4>
          <p>Explore open positions and keep track of the roles you have applied for.</p>
          <span className="class-meta">Open roles · Applications</span>
        </article>
      </div>
    )
  },
  Review: {
    title: 'What teams say',
    lead: 'A few notes from teams using SmartHR to organize their hiring workflow.',
    body: (
      <>
        <div className="review-summary-banner">
          <span className="stars-row" aria-label="5 out of 5 stars">★★★★★</span>
          <span className="rating-score">Built for better hiring</span>
          <span className="rating-sub">A unified workspace for recruiters and candidates</span>
        </div>
        <div className="reviews-list">
          <article className="review-item">
            <div className="rev-header">
              <strong>Recruiting team</strong>
              <span className="rev-stars" aria-label="5 out of 5 stars">★★★★★</span>
            </div>
            <span className="rev-title">A clearer hiring pipeline</span>
            <p className="rev-body">Having candidate profiles, job requirements, and interview progress together makes it easier to stay organized.</p>
          </article>
          <article className="review-item">
            <div className="rev-header">
              <strong>Talent partner</strong>
              <span className="rev-stars" aria-label="5 out of 5 stars">★★★★★</span>
            </div>
            <span className="rev-title">Useful screening tools</span>
            <p className="rev-body">The role and skills overview helps our team focus conversations on the experience that matters.</p>
          </article>
        </div>
      </>
    )
  },
  Contact: {
    title: 'Contact us',
    lead: 'Send a note to the SmartHR team.',
    body: null
  }
};

export default function LandingModals({ type, onClose }) {
  const [submitted, setSubmitted] = useState(false);
  const content = modalContent[type];

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!content) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="modal-overlay" onMouseDown={event => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section
        className="modal-content modal-ref-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="landing-modal-title"
      >
        <header className="modal-header">
          <div className="modal-header-title">
            <IconBookOpen size={19} />
            <h2 id="landing-modal-title">{content.title}</h2>
          </div>
          <button className="btn-close" onClick={onClose} aria-label="Close dialog">
            <IconX size={20} />
          </button>
        </header>
        <div className="modal-body">
          <p className="modal-lead">{content.lead}</p>
          {type === 'Contact' ? (
            <>
              <div className="contact-details-card">
                <div className="contact-detail-row">
                  <span>HR Department</span>
                  <strong>SmartHR Talent &amp; HR Desk</strong>
                </div>
                <div className="contact-detail-row">
                  <span>HR Email</span>
                  <strong>abiabinesh@gmail.com</strong>
                </div>
                <div className="contact-detail-row">
                  <span>HR Phone</span>
                  <strong>+91 98765 43210</strong>
                </div>
                <div className="contact-detail-row">
                  <span>Office &amp; Hours</span>
                  <strong>Chennai, India · Mon-Fri 9 AM - 6 PM</strong>
                </div>
              </div>
              {submitted ? (
                <div className="contact-success-state">
                  <IconCheckCircle size={32} />
                  <h3>Thanks for reaching out</h3>
                  <p>Our HR team will get back to you soon.</p>
                </div>
              ) : (
                <form className="ai-jd-inputs" onSubmit={handleSubmit}>
                  <div className="form-group">
                    <label htmlFor="contact-name">Name</label>
                    <input id="contact-name" name="name" autoComplete="name" required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="contact-email">Email</label>
                    <input id="contact-email" name="email" type="email" autoComplete="email" required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="contact-message">Message</label>
                    <textarea id="contact-message" name="message" rows="4" required />
                  </div>
                  <div className="modal-footer">
                    <button className="btn-secondary" type="button" onClick={onClose}>Cancel</button>
                    <button className="btn-primary" type="submit">Send message</button>
                  </div>
                </form>
              )}
            </>
          ) : content.body}
        </div>
      </section>
    </div>
  );
}
