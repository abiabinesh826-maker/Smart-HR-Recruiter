import express from 'express';
import { db } from '../db/database.js';
import { requireRole } from '../middleware/auth.js';

const router = express.Router();

router.get('/my', requireRole('user', 'candidate'), (req, res) => {
  try {
    const apps = db.getUserApplications(req.user.id);
    return res.json({ success: true, applications: apps });
  } catch (err) {
    console.error('Fetch applications error:', err);
    return res.status(500).json({ error: 'Failed to retrieve applications.' });
  }
});

// POST /api/applications/apply - Candidate applies to a job
router.post('/apply', requireRole('user', 'candidate'), (req, res) => {
  try {
    const user = db.findUserById(req.user.id);
    const dbRole = String(user?.role || '').toLowerCase();
    if (dbRole === 'admin' || dbRole === 'recruiter') {
      return res.status(403).json({
        error: 'Recruiter accounts cannot apply to jobs. Use a separate candidate account.'
      });
    }

    const { jobId } = req.body;
    if (!jobId) {
      return res.status(400).json({ error: 'Job ID is required.' });
    }

    const job = db.getJobById(jobId);
    if (!job) {
      return res.status(404).json({ error: 'Job requisition not found.' });
    }
    if (job.status?.toLowerCase() !== 'active') {
      return res.status(400).json({ error: 'This job is no longer accepting applications.' });
    }

    const existingApplication = db.getUserApplications(req.user.id)
      .find(application => application.jobId === jobId);
    if (existingApplication) {
      return res.status(409).json({ error: 'You have already applied to this job.' });
    }

    const application = db.createApplication(req.user.id, jobId);

    const existingCand = db.getCandidates()
      .find(candidate => candidate.email === user.email && candidate.targetJobId === jobId);

    if (!existingCand) {
      const savedProfile = db.getCandidateProfile(req.user.id);
      const profileSkills = Array.isArray(savedProfile?.profile?.skills)
        ? savedProfile.profile.skills.map(s => String(s).trim()).filter(Boolean)
        : [];
      const profileSkillsLower = new Set(profileSkills.map(s => s.toLowerCase()));
      const requiredSkills = Array.isArray(job.skillsRequired)
        ? job.skillsRequired.map(s => String(s).trim()).filter(Boolean)
        : [];

      let matchScore = 0;
      let matchedSkills = [];
      let missingSkills = [...requiredSkills];
      let summary = 'Profile incomplete: no skills added yet.';

      if (profileSkills.length > 0 && requiredSkills.length > 0) {
        matchedSkills = requiredSkills.filter(skill => profileSkillsLower.has(skill.toLowerCase()));
        missingSkills = requiredSkills.filter(skill => !profileSkillsLower.has(skill.toLowerCase()));
        matchScore = Math.round((matchedSkills.length / requiredSkills.length) * 100);
        summary = `Matched ${matchedSkills.length} of ${requiredSkills.length} required skills from candidate profile.`;
      }

      db.createCandidate({
        name: user.name,
        email: user.email,
        role: job.title,
        targetJobId: jobId,
        stage: 'applied',
        matchScore,
        experience: 'Applied via Candidate Portal',
        education: '',
        notes: 'Submitted application from self-service portal.',
        skipApplicantIncrement: true,
        matchDetails: {
          matchedSkills,
          missingSkills,
          summary
        }
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Application submitted successfully!',
      application
    });
  } catch (err) {
    console.error('Apply job error:', err);
    return res.status(500).json({ error: 'Failed to submit application.' });
  }
});

router.patch('/:id/status', requireRole('admin', 'recruiter'), (req, res) => {
  const allowedStatuses = [
    'Application Submitted',
    'Under Review',
    'Interview Scheduled',
    'Offer Extended',
    'Hired',
    'Rejected'
  ];
  const { status } = req.body || {};
  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ error: 'Choose a valid application status.' });
  }
  if (!db.updateApplicationStatus(req.params.id, status)) {
    return res.status(404).json({ error: 'Application not found.' });
  }
  return res.json({ success: true, status });
});

export default router;
