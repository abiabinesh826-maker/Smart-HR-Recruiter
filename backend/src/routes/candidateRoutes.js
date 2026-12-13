import express from 'express';
import { db } from '../db/database.js';
import { requireRole } from '../middleware/auth.js';

const router = express.Router();
router.use(requireRole('admin', 'recruiter'));


function attachProfileFlags(candidate) {
  if (!candidate) return candidate;
  const user = candidate.email ? db.findUserByEmail(candidate.email) : null;
  if (!user) {
    return { ...candidate, hasProfile: false, hasResume: false };
  }
  const saved = db.getCandidateProfile(user.id);
  const p = saved?.profile || {};
  const hasProfile = Boolean(
    p.name ||
    p.phone ||
    p.location ||
    (Array.isArray(p.skills) && p.skills.length > 0) ||
    (Array.isArray(p.education) && p.education.length > 0) ||
    (Array.isArray(p.experience) && p.experience.length > 0)
  );
  const hasResume = Boolean(saved?.resume?.data);
  return { ...candidate, hasProfile, hasResume };
}


router.get('/', (req, res) => {
  try {
    const { jobId, stage } = req.query;
    let candidates = db.getCandidates();

    if (jobId && jobId !== 'all') {
      candidates = candidates.filter(c => c.targetJobId === jobId);
    }
    if (stage) {
      candidates = candidates.filter(c => c.stage === stage);
    }

    return res.json({ success: true, candidates: candidates.map(attachProfileFlags) });
  } catch (err) {
    console.error('Fetch candidates error:', err);
    return res.status(500).json({ error: 'Failed to retrieve candidates.' });
  }
});


router.get('/:id/profile', (req, res) => {
  try {
    const candidate = db.getCandidateById(req.params.id);
    if (!candidate) {
      return res.status(404).json({ error: 'Candidate not found.' });
    }

    const user = candidate.email ? db.findUserByEmail(candidate.email) : null;
    if (!user) {
      return res.json({ success: true, profile: null, resume: null });
    }

    const saved = db.getCandidateProfile(user.id);
    const p = saved?.profile || {};
    const hasProfileData = Boolean(
      p.name || p.phone || p.location ||
      (Array.isArray(p.skills) && p.skills.length > 0) ||
      (Array.isArray(p.education) && p.education.length > 0) ||
      (Array.isArray(p.experience) && p.experience.length > 0)
    );

    return res.json({
      success: true,
      profile: hasProfileData ? {
        phone: p.phone || '',
        location: p.location || '',
        skills: Array.isArray(p.skills) ? p.skills : [],
        education: Array.isArray(p.education) ? p.education : [],
        experience: Array.isArray(p.experience) ? p.experience : []
      } : null,
      resume: saved?.resume ? {
        name: saved.resume.name,
        type: saved.resume.type
      } : null
    });
  } catch (err) {
    console.error('Fetch candidate profile error:', err);
    return res.status(500).json({ error: 'Failed to retrieve candidate profile.' });
  }
});


router.get('/:id/resume', (req, res) => {
  try {
    const candidate = db.getCandidateById(req.params.id);
    if (!candidate) {
      return res.status(404).json({ error: 'Candidate not found.' });
    }

    const user = candidate.email ? db.findUserByEmail(candidate.email) : null;
    const saved = user ? db.getCandidateProfile(user.id) : null;
    if (!saved?.resume?.data) {
      return res.status(404).json({ error: 'Resume not found for this candidate.' });
    }

    const match = String(saved.resume.data).match(/^data:([^;]+);base64,([A-Za-z0-9+/]+=*)$/);
    if (!match) {
      return res.status(400).json({ error: 'Stored resume format is invalid.' });
    }

    const fileBuffer = Buffer.from(match[2], 'base64');
    const contentType = saved.resume.type || match[1] || 'application/octet-stream';
    const safeFileName = String(saved.resume.name || 'resume').replace(/["\r\n\\]/g, '_');

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}"`);
    return res.send(fileBuffer);
  } catch (err) {
    console.error('Download candidate resume error:', err);
    return res.status(500).json({ error: 'Failed to download candidate resume.' });
  }
});


router.get('/:id', (req, res) => {
  const candidate = db.getCandidateById(req.params.id);
  if (!candidate) {
    return res.status(404).json({ error: 'Candidate not found.' });
  }
  return res.json({ success: true, candidate: attachProfileFlags(candidate) });
});


router.post('/', (req, res) => {
  try {
    const { name, email, role, targetJobId, matchScore, experience, education, notes, matchDetails } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Candidate name is required.' });
    }

    const newCand = db.createCandidate({
      name: name.trim(),
      email: email || '',
      role: role || 'Candidate',
      targetJobId: targetJobId || '',
      matchScore: typeof matchScore === 'number' ? matchScore : 80,
      experience: experience || 'Not specified',
      education: education || '',
      notes: notes || '',
      stage: 'screen',
      location: req.body.location || 'Remote',
      matchDetails: matchDetails || {
        matchedSkills: [],
        missingSkills: [],
        summary: 'Directly screened profile.'
      }
    });

    return res.status(201).json({ success: true, candidate: newCand });
  } catch (err) {
    console.error('Create candidate error:', err);
    return res.status(500).json({ error: 'Failed to add candidate to pipeline.' });
  }
});


const STAGE_TO_APPLICATION_STATUS = {
  applied: 'Application Submitted',
  screen: 'Under Review',
  technical_interview: 'Interview Scheduled',
  offer: 'Offer Extended',
  hired: 'Hired'
};

router.patch('/:id/stage', (req, res) => {
  try {
    const { stage } = req.body;
    if (!stage) {
      return res.status(400).json({ error: 'Stage parameter is required.' });
    }
    if (!Object.prototype.hasOwnProperty.call(STAGE_TO_APPLICATION_STATUS, stage)) {
      return res.status(400).json({ error: 'Invalid pipeline stage.' });
    }

    const updated = db.updateCandidate(req.params.id, { stage });
    if (!updated) {
      return res.status(404).json({ error: 'Candidate not found.' });
    }

    // Sync candidate user's application status silently if a matching user/application exists
    try {
      const user = updated.email ? db.findUserByEmail(updated.email) : null;
      if (user && updated.targetJobId) {
        const app = db.getUserApplications(user.id).find(a => a.jobId === updated.targetJobId);
        if (app) {
          db.updateApplicationStatus(app.id, STAGE_TO_APPLICATION_STATUS[stage]);
        }
      }
    } catch (syncErr) {
      console.warn('Application status sync skipped:', syncErr.message);
    }

    return res.json({ success: true, candidate: updated });
  } catch (err) {
    console.error('Update stage error:', err);
    return res.status(500).json({ error: 'Failed to update candidate stage.' });
  }
});


router.patch('/:id/notes', (req, res) => {
  try {
    const { notes } = req.body;
    const updated = db.updateCandidate(req.params.id, { notes: notes || '' });
    if (!updated) {
      return res.status(404).json({ error: 'Candidate not found.' });
    }
    return res.json({ success: true, candidate: updated });
  } catch (err) {
    console.error('Update notes error:', err);
    return res.status(500).json({ error: 'Failed to update candidate notes.' });
  }
});


router.delete('/:id', (req, res) => {
  try {
    const deleted = db.deleteCandidate(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Candidate not found.' });
    }
    return res.json({ success: true, message: 'Candidate removed from pipeline.' });
  } catch (err) {
    console.error('Delete candidate error:', err);
    return res.status(500).json({ error: 'Failed to delete candidate.' });
  }
});

export default router;
