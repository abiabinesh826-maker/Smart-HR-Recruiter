import express from 'express';
import { db } from '../db/database.js';
import { AiAgentService } from '../services/aiAgentService.js';
import { sendEmail } from '../utils/mailer.js';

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
