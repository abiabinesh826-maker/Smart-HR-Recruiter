import express from 'express';
import { db } from '../db/database.js';

const router = express.Router();
const RESUME_MAX_BYTES = 5 * 1024 * 1024;
const PHOTO_MAX_LENGTH = 2 * 1024 * 1024;
const RESUME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain'
]);

function cleanList(value, fields) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 20).map(item => {
    const cleaned = {};
    for (const field of fields) {
      if (typeof item?.[field] === 'string') cleaned[field] = item[field].trim().slice(0, 500);
    }
    return cleaned;
  });
}

router.get('/', (req, res) => {
  return res.json({ success: true, ...db.getCandidateProfile(req.user.id) });
});

router.put('/', (req, res) => {
  const { profile } = req.body || {};
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    return res.status(400).json({ error: 'A candidate profile is required.' });
  }

  const photoData = typeof profile.photoData === 'string' ? profile.photoData : '';
  if (photoData.length > PHOTO_MAX_LENGTH ||
      (photoData && !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(photoData))) {
    return res.status(400).json({ error: 'Profile photo must be a PNG, JPEG, or WebP image under 1.5 MB.' });
  }

  const updatedProfile = {
    name: typeof profile.name === 'string' ? profile.name.trim().slice(0, 120) : '',
    phone: typeof profile.phone === 'string' ? profile.phone.trim().slice(0, 40) : '',
    location: typeof profile.location === 'string' ? profile.location.trim().slice(0, 120) : '',
    photoData,
    education: cleanList(profile.education, ['school', 'degree', 'year']),
    skills: Array.isArray(profile.skills)
      ? profile.skills.filter(skill => typeof skill === 'string').slice(0, 50).map(skill => skill.trim().slice(0, 80))
      : [],
    experience: cleanList(profile.experience, ['company', 'title', 'period', 'details'])
  };
  if (!updatedProfile.name) {
    return res.status(400).json({ error: 'Full name is required.' });
  }

  const saved = db.saveCandidateProfile(req.user.id, updatedProfile);
  db.updateUser(req.user.id, {
    name: updatedProfile.name,
    avatar: updatedProfile.name.charAt(0).toUpperCase()
  });
  const user = db.findUserById(req.user.id);
  return res.json({
    success: true,
    ...saved,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      title: user.title,
      avatar: user.avatar
    }
  });
});

router.post('/resume', (req, res) => {
  const { name, type, data } = req.body || {};
  const match = typeof data === 'string'
    ? data.match(/^data:([^;]+);base64,([A-Za-z0-9+/]+=*)$/)
    : null;

  if (!name || typeof name !== 'string' || name.length > 255 || !match ||
      !RESUME_TYPES.has(type) || match[1] !== type) {
    return res.status(400).json({ error: 'Upload a PDF, Word, or plain text resume.' });
  }

  const resumeBytes = Buffer.from(match[2], 'base64');
  if (!resumeBytes.length || resumeBytes.length > RESUME_MAX_BYTES) {
    return res.status(400).json({ error: 'Resume files must be smaller than 5 MB.' });
  }

  const saved = db.saveCandidateResume(req.user.id, { name, type, data });
  return res.json({ success: true, resume: saved.resume });
});

export default router;
