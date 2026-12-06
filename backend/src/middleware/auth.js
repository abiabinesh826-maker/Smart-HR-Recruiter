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

  if (sign !== expected) {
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
    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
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
