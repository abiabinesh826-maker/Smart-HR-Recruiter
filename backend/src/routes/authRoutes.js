import express from 'express';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import { db, hashPassword } from '../db/database.js';
import { CONFIG } from '../config.js';
import { checkToken } from '../middleware/auth.js';
import { sendEmail } from '../utils/mailer.js';

const router = express.Router();

// Limit auth endpoints to 10 requests per 15 minutes per IP
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again later.' }
});

function getPasswordFingerprint(passwordHash) {
  return crypto.createHash('sha256').update(passwordHash || '').digest('hex').slice(0, 16);
}

function generateResetToken(user) {
  const payload = {
    email: user.email,
    purpose: 'reset',
    exp: Math.floor(Date.now() / 1000) + (15 * 60),
    fp: getPasswordFingerprint(user.passwordHash)
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', CONFIG.JWT_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${signature}`;
}

function verifyResetToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', CONFIG.JWT_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (payload.purpose !== 'reset' || !payload.email || typeof payload.exp !== 'number') {
      return null;
    }
    if (payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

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


router.post('/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!cleanEmail || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = db.findUserByEmail(cleanEmail);
    const hashedInput = hashPassword(password);
    if (!user || user.passwordHash !== hashedInput) {
      return res.status(401).json({ error: 'Invalid email or password.' });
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


router.post('/signup', authLimiter, async (req, res) => {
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


router.post('/forgot-password', authLimiter, async (req, res) => {
  const { email } = req.body;
  const cleanEmail = (email || '').trim().toLowerCase();
  const genericMessage = 'If this email is registered, a reset link has been sent.';

  const user = cleanEmail ? db.findUserByEmail(cleanEmail) : null;
  if (user) {
    const token = generateResetToken(user);
    const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
    const resetLink = `${frontendUrl}/reset-password?token=${encodeURIComponent(token)}`;
    try {
      await sendEmail(
        user.email,
        'Smart HR - Password Reset Request',
        `You requested a password reset. Open this link within 15 minutes to set a new password:\n\n${resetLink}\n\nIf you did not request this, you can ignore this email.`
      );
    } catch (err) {
      console.log(`[DEV] Password reset link for ${user.email}: ${resetLink}`);
    }
  }

  return res.status(200).json({
    success: true,
    message: genericMessage
  });
});


router.post('/reset-password', authLimiter, (req, res) => {
  const { token, newPassword } = req.body;
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }

  const invalidMessage = 'Reset link is invalid or has expired.';
  const payload = verifyResetToken(token);
  if (!payload || !payload.email || !payload.fp) {
    return res.status(400).json({ error: invalidMessage });
  }

  const user = db.findUserByEmail(payload.email);
  if (!user || getPasswordFingerprint(user.passwordHash) !== payload.fp) {
    return res.status(400).json({ error: invalidMessage });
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
    dbRole: user.role,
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
