import express from 'express';
import { db } from '../db/database.js';
import { requireRole } from '../middleware/auth.js';

const router = express.Router();


router.get('/', (req, res) => {
  try {
    const { status } = req.query;
    let jobs = db.getJobs();
    if (status) {
      jobs = jobs.filter(j => j.status?.toLowerCase() === status.toLowerCase());
    }
    return res.json({ success: true, jobs });
  } catch (err) {
    console.error('Fetch jobs error:', err);
    return res.status(500).json({ error: 'Failed to retrieve jobs.' });
  }
});


router.get('/:id', (req, res) => {
  const job = db.getJobById(req.params.id);
  if (!job) {
    return res.status(404).json({ error: 'Job requisition not found.' });
  }
  return res.json({ success: true, job });
});


router.post('/', requireRole('admin', 'recruiter'), (req, res) => {
  try {
    const { title, department, location, salaryRange, experience, skillsRequired, description } = req.body;
    if (!title || !department) {
      return res.status(400).json({ error: 'Title and department are required.' });
    }

    const skills = Array.isArray(skillsRequired)
      ? skillsRequired
      : (skillsRequired || '').split(',').map(s => s.trim()).filter(Boolean);

    const newJob = db.createJob({
      title: title.trim(),
      department: department.trim(),
      location: location || 'Remote',
      salaryRange: salaryRange || 'Competitive',
      experience: experience || '3+ years',
      skillsRequired: skills,
      description: description || 'Exciting career opportunity at SmartHR.'
    });

    return res.status(201).json({ success: true, job: newJob });
  } catch (err) {
    console.error('Create job error:', err);
    return res.status(500).json({ error: 'Failed to create job requisition.' });
  }
});

// PUT /api/jobs/:id - Update job requisition
router.put('/:id', requireRole('admin', 'recruiter'), (req, res) => {
  try {
    const updated = db.updateJob(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ error: 'Job not found.' });
    }
    return res.json({ success: true, job: updated });
  } catch (err) {
    console.error('Update job error:', err);
    return res.status(500).json({ error: 'Failed to update job.' });
  }
});

// DELETE /api/jobs/:id - Delete job requisition
router.delete('/:id', requireRole('admin', 'recruiter'), (req, res) => {
  try {
    const deleted = db.deleteJob(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Job not found.' });
    }
    return res.json({ success: true, message: 'Job requisition deleted successfully.' });
  } catch (err) {
    console.error('Delete job error:', err);
    return res.status(500).json({ error: 'Failed to delete job.' });
  }
});

export default router;
