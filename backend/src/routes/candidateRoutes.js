import express from 'express';
import { db } from '../db/database.js';
import { requireRole } from '../middleware/auth.js';

const router = express.Router();
router.use(requireRole('admin', 'recruiter'));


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

    return res.json({ success: true, candidates });
  } catch (err) {
    console.error('Fetch candidates error:', err);
    return res.status(500).json({ error: 'Failed to retrieve candidates.' });
  }
});


router.get('/:id', (req, res) => {
  const candidate = db.getCandidateById(req.params.id);
  if (!candidate) {
    return res.status(404).json({ error: 'Candidate not found.' });
  }
  return res.json({ success: true, candidate });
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


router.patch('/:id/stage', (req, res) => {
  try {
    const { stage } = req.body;
    if (!stage) {
      return res.status(400).json({ error: 'Stage parameter is required.' });
    }

    const updated = db.updateCandidate(req.params.id, { stage });
    if (!updated) {
      return res.status(404).json({ error: 'Candidate not found.' });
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
