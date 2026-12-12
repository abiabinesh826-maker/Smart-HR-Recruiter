import express from 'express';
import { db } from '../db/database.js';
import { requireRole } from '../middleware/auth.js';
import { AiAgentService } from '../services/aiAgentService.js';
import { sendEmail } from '../utils/mailer.js';
import { extractResumeText } from '../utils/resumeExtractor.js';

const router = express.Router();

router.post('/screen-resume', async (req, res) => {
  try {
    const { jobId, resumeText, candidateName, candidateEmail } = req.body;
    if (!jobId) {
      return res.status(400).json({ error: 'Job ID is required for screening.' });
    }
    if (!resumeText || !resumeText.trim()) {
      return res.status(400).json({ error: 'Resume text is required.' });
    }

    const job = db.getJobById(jobId);
    if (!job) {
      return res.status(404).json({ error: 'Job not found.' });
    }

    const analysis = await AiAgentService.screenResume({
      job,
      resumeText,
      candidateName,
      candidateEmail
    });

    return res.json({ success: true, analysis });
  } catch (err) {
    console.error('AI screen-resume error:', err);
    return res.status(500).json({ error: err.message || 'AI Screening analysis failed.' });
  }
});


router.post('/extract-resume-text', async (req, res) => {
  try {
    const { name, type, data } = req.body || {};
    const text = await extractResumeText({ name, type, data });
    return res.json({ success: true, text });
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Could not extract resume text.' });
  }
});


router.post('/screen-candidate', requireRole('admin', 'recruiter'), async (req, res) => {
  try {
    const { candidateId } = req.body || {};
    if (!candidateId) {
      return res.status(400).json({ error: 'Candidate ID is required.' });
    }

    const candidate = db.getCandidateById(candidateId);
    if (!candidate) {
      return res.status(404).json({ error: 'Candidate not found.' });
    }

    const job = candidate.targetJobId
      ? db.getJobById(candidate.targetJobId)
      : db.getJobs().find(j => (j.title || '').toLowerCase() === (candidate.role || '').toLowerCase());
    if (!job) {
      return res.status(404).json({ error: 'Target job requisition not found.' });
    }

    const user = candidate.email ? db.findUserByEmail(candidate.email) : null;
    const saved = user ? db.getCandidateProfile(user.id) : null;
    const profile = saved?.profile || {};
    const resume = saved?.resume || null;

    const hasProfile = Boolean(
      profile.name ||
      profile.phone ||
      profile.location ||
      (Array.isArray(profile.skills) && profile.skills.length > 0) ||
      (Array.isArray(profile.education) && profile.education.length > 0) ||
      (Array.isArray(profile.experience) && profile.experience.length > 0)
    );

    if (!resume?.data && !hasProfile) {
      return res.status(400).json({ error: 'This candidate has no resume or profile yet.' });
    }

    const textParts = [];
    if (resume?.data) {
      try {
        const extracted = await extractResumeText(resume);
        textParts.push(extracted);
      } catch (extractErr) {
        if (!hasProfile) {
          return res.status(400).json({ error: extractErr.message || 'Could not read candidate resume.' });
        }
      }
    }

    if (Array.isArray(profile.skills) && profile.skills.length > 0) {
      textParts.push(`Skills: ${profile.skills.join(', ')}`);
    }
    if (Array.isArray(profile.education) && profile.education.length > 0) {
      const eduText = profile.education
        .map(e => [e.degree, e.school, e.year].filter(Boolean).join(' '))
        .filter(Boolean)
        .join('; ');
      if (eduText) textParts.push(`Education: ${eduText}`);
    }
    if (Array.isArray(profile.experience) && profile.experience.length > 0) {
      const expText = profile.experience
        .map(e => [e.title, e.company, e.period, e.details].filter(Boolean).join(' '))
        .filter(Boolean)
        .join('; ');
      if (expText) textParts.push(`Experience: ${expText}`);
    }

    const combinedText = textParts.join('\n').trim();
    if (!combinedText) {
      return res.status(400).json({ error: 'This candidate has no resume or profile yet.' });
    }

    const analysis = await AiAgentService.screenResume({
      job,
      resumeText: combinedText,
      candidateName: candidate.name,
      candidateEmail: candidate.email
    });

    const matchDetails = {
      matchedSkills: analysis.matchedSkills,
      missingSkills: analysis.missingSkills,
      summary: analysis.summary
    };

    const updatedCandidate = db.updateCandidate(candidate.id, {
      matchScore: analysis.matchScore,
      matchDetails
    });

    db.addHistory({
      id: `hist-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      jobTitle: job.title,
      files: 1,
      details: `${candidate.name} - ${analysis.matchScore}% match`
    });

    return res.json({
      success: true,
      analysis,
      candidate: updatedCandidate
    });
  } catch (err) {
    console.error('AI screen-candidate error:', err);
    return res.status(500).json({ error: err.message || 'Failed to screen candidate.' });
  }
});


router.post('/copilot-chat', async (req, res) => {
  try {
    const { message } = req.body;
    const jobs = db.getJobs();
    const candidates = db.getCandidates();

    const response = await AiAgentService.copilotChat({
      message,
      jobs,
      candidates
    });

    return res.json({ success: true, ...response });
  } catch (err) {
    console.error('AI copilot error:', err);
    return res.status(500).json({ error: 'Copilot query failed.' });
  }
});


router.post('/generate-questions', (req, res) => {
  try {
    const { jobId } = req.body;
    const job = db.getJobById(jobId);
    if (!job) {
      return res.status(404).json({ error: 'Job not found.' });
    }

    
    let kit = db.getInterviewKit(jobId);
    if (!kit) {
      kit = AiAgentService.generateInterviewKit(job);
      db.saveInterviewKit(jobId, kit);
    }

    return res.json({ success: true, questions: kit, job });
  } catch (err) {
    console.error('AI generate questions error:', err);
    return res.status(500).json({ error: 'Failed to generate interview questions.' });
  }
});


router.post('/generate-email', (req, res) => {
  try {
    const { templateType, candidateId, jobId } = req.body;
    const candidate = candidateId ? db.getCandidateById(candidateId) : null;
    const job = jobId ? db.getJobById(jobId) : (candidate?.targetJobId ? db.getJobById(candidate.targetJobId) : null);

    const email = AiAgentService.generateEmail({
      templateType: templateType || 'interview_invite',
      candidate,
      job,
      senderName: req.user?.name
    });

    return res.json({ success: true, ...email });
  } catch (err) {
    console.error('AI generate email error:', err);
    return res.status(500).json({ error: 'Failed to draft email.' });
  }
});


router.post('/send-email', async (req, res) => {
  try {
    const { to, candidateId, subject, body } = req.body;

    let recipientEmail = to;
    if (!recipientEmail && candidateId) {
      const candidate = db.getCandidateById(candidateId);
      if (candidate && candidate.email) {
        recipientEmail = candidate.email;
      }
    }

    if (!recipientEmail || !recipientEmail.trim()) {
      return res.status(400).json({ error: 'Candidate email is required.' });
    }

    if (!subject || !subject.trim()) {
      return res.status(400).json({ error: 'Subject is required.' });
    }

    if (!body || !body.trim()) {
      return res.status(400).json({ error: 'Email message body is required.' });
    }

    await sendEmail(recipientEmail.trim(), subject.trim(), body);

    return res.json({ success: true, message: 'Email sent successfully.' });
  } catch (err) {
    console.error('Send email error:', err);
    return res.status(500).json({ error: err.message || 'Failed to send email.' });
  }
});

export default router;
