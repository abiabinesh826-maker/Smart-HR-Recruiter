import express from 'express';
import crypto from 'crypto';
import { db, hashPassword } from '../db/database.js';
import { CONFIG } from '../config.js';
import { checkToken } from '../middleware/auth.js';

const router = express.Router();

function generateJwt(user) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    sub: user.email,
    id: user.id,
    name: user.name,
    role: user.role,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (60 * 60 * 24 * 7)
  })).toString('base64url');

  const signature = crypto
    .createHmac('sha256', CONFIG.JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');

  return `${header}.${payload}.${signature}`;
}


router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!cleanEmail || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = db.findUserByEmail(cleanEmail);
    if (!user) {
      return res.status(401).json({ error: 'No account found with this email address.' });
    }

    const hashedInput = hashPassword(password);
    const isMatch = (user.passwordHash === hashedInput) || (user.passwordHash === password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Incorrect password. Please verify and try again.' });
    }

    const token = generateJwt(user);
    const userPayload = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      title: user.title || (String(user.role || '').toLowerCase() === 'admin' ? 'Lead Talent Partner & Admin' : 'Candidate'),
      avatar: user.avatar || user.name.charAt(0).toUpperCase()
    };

    return res.json({
      success: true,
      access_token: token,
      token,
      user: userPayload
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Internal server error during authentication.' });
  }
});


router.post('/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!name || !cleanEmail || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const existing = db.findUserByEmail(cleanEmail);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const newUser = db.createUser({
      name: name.trim(),
      email: cleanEmail,
      passwordHash: hashPassword(password),
      role: 'user',
      title: 'Registered Candidate',
      avatar: name.trim().charAt(0).toUpperCase()
    });

    const token = generateJwt(newUser);
    const userPayload = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      title: newUser.title,
      avatar: newUser.avatar
    };

    return res.status(201).json({
      success: true,
      access_token: token,
      token,
      user: userPayload
    });
  } catch (err) {
    console.error('Signup error:', err);
    return res.status(500).json({ error: 'Internal server error during registration.' });
  }
});


router.post('/forgot-password', (req, res) => {
  const { email } = req.body;
  const cleanEmail = (email || '').trim().toLowerCase();

  const user = db.findUserByEmail(cleanEmail);
  if (!user) {
    return res.status(404).json({ error: 'No registered account found with this email.' });
  }

  const resetToken = Buffer.from(`${cleanEmail}:${Date.now()}`).toString('base64url');
  return res.json({
    success: true,
    message: `Password reset link dispatched for ${cleanEmail}.`,
    resetToken
  });
});


router.post('/reset-password', (req, res) => {
  const { email, newPassword } = req.body;
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }

  const cleanEmail = (email || '').trim().toLowerCase();
  const user = db.findUserByEmail(cleanEmail);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  db.updateUser(user.id, { passwordHash: hashPassword(newPassword) });
  return res.json({ success: true, message: 'Password has been updated successfully.' });
});


router.post('/switch-role', checkToken, (req, res) => {
  
  const user = db.findUserById(req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const targetRole = String(req.body?.targetRole || '').toLowerCase();
  const newRole = targetRole === 'user' || targetRole === 'candidate' ? 'user' : 'admin';
  const currentRole = String(user.role || '').toLowerCase();

  
  if (newRole === 'admin' && currentRole !== 'admin' && currentRole !== 'recruiter') {
    return res.status(403).json({ error: 'You are not allowed to switch to recruiter.' });
  }

  
  const sessionUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: newRole,
    title: newRole === 'admin' ? 'Lead Talent Partner & Admin' : 'Senior Candidate',
    avatar: user.avatar || user.name.charAt(0).toUpperCase()
  };

  const token = generateJwt(sessionUser);
  return res.json({
    success: true,
    token,
    user: sessionUser
  });
});

export default router;
