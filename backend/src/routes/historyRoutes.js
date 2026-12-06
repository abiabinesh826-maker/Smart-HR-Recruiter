import express from 'express';
import { db } from '../db/database.js';

const router = express.Router();


router.get('/', (req, res) => {
  try {
    const history = db.getHistory();
    return res.json({ success: true, history });
  } catch (err) {
    console.error('Get history error:', err);
    return res.status(500).json({ error: 'Failed to load history.' });
  }
});


router.post('/', (req, res) => {
  try {
    const { id, date, jobTitle, files, details } = req.body || {};
    if (!jobTitle) {
      return res.status(400).json({ error: 'Job title is required.' });
    }
    const item = db.addHistory({ id, date, jobTitle, files, details });
    return res.status(201).json({ success: true, item });
  } catch (err) {
    console.error('Add history error:', err);
    return res.status(500).json({ error: 'Failed to save history entry.' });
  }
});


router.delete('/:id', (req, res) => {
  try {
    const removed = db.deleteHistory(req.params.id);
    if (!removed) {
      return res.status(404).json({ error: 'History item not found.' });
    }
    return res.json({ success: true });
  } catch (err) {
    console.error('Delete history error:', err);
    return res.status(500).json({ error: 'Failed to delete history entry.' });
  }
});


router.delete('/', (req, res) => {
  try {
    db.clearHistory();
    return res.json({ success: true });
  } catch (err) {
    console.error('Clear history error:', err);
    return res.status(500).json({ error: 'Failed to clear history.' });
  }
});

export default router;
