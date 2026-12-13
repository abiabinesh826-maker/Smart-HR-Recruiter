import crypto from 'crypto';
import { CONFIG } from '../config.js';
import { db } from '../db/database.js';

export function checkToken(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.replace('Bearer ', '').trim();

  if (!token) {
    return res.status(401).json({ error: 'Please login first.' });
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return res.status(401).json({ error: 'Please login first.' });
  }

  const [head, body, sign] = parts;

  const expected = crypto
    .createHmac('sha256', CONFIG.JWT_SECRET)
    .update(`${head}.${body}`)
    .digest('base64url');

  const signBuf = Buffer.from(sign, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (signBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(signBuf, expectedBuf)) {
    return res.status(401).json({ error: 'Invalid token.' });
  }

  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      return res.status(401).json({ error: 'Token expired. Login again.' });
    }
    const user = db.findUserById(payload.id);
    if (!user) {
      return res.status(401).json({ error: 'Invalid session. Please login again.' });
    }
    // Admin/recruiter account "candidate view"-ku switch panna, token-la role = 'user'.
    // Munnadi DB role (admin) mattum use pannathaala candidate APIs 403 kudutthuchu.
    // Ippo: admin -> user (downgrade) mattum allow. User -> admin upgrade ippodhum DB role-ai vachu mattum.
    const dbRole = String(user.role || '').toLowerCase();
    const tokenRole = String(payload.role || '').toLowerCase();
    const dbIsStaff = dbRole === 'admin' || dbRole === 'recruiter';
    const effectiveRole = dbIsStaff && (tokenRole === 'user' || tokenRole === 'candidate')
      ? 'user'
      : user.role;

    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: effectiveRole
    };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token.' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission to access this resource.' });
    }
    next();
  };
}
