import express from 'express';
import { db } from '../db/database.js';

const router = express.Router();


router.get('/', (req, res) => {
  try {
    const jobs = db.getJobs();
    const candidates = db.getCandidates();

    const activeJobs = jobs.filter(j => j.status === 'Active');
    const totalScreened = candidates.length;
    const avgScore = totalScreened
      ? Math.round(candidates.reduce((sum, c) => sum + (c.matchScore || 0), 0) / totalScreened)
      : 0;

    
    const stageCounts = {
      applied: 0,
      screen: 0,
      technical_interview: 0,
      offer: 0,
      hired: 0
    };

    candidates.forEach(c => {
      const stage = c.stage || 'applied';
      if (stageCounts[stage] !== undefined) {
        stageCounts[stage]++;
      } else if (stage.includes('interview')) {
        stageCounts.technical_interview++;
      } else {
        stageCounts.screen++;
      }
    });

   
    const deptStats = {};
    jobs.forEach(j => {
      deptStats[j.department] = (deptStats[j.department] || 0) + (j.applicants || 0);
    });

    return res.json({
      success: true,
      metrics: {
        activeRequisitions: activeJobs.length,
        totalScreened,
        averageMatchScore: avgScore,
        activeLoops: stageCounts.technical_interview,
        offersExtended: stageCounts.offer + stageCounts.hired
      },
      stageCounts,
      departmentBreakdown: deptStats
    });
  } catch (err) {
    console.error('Analytics error:', err);
    return res.status(500).json({ error: 'Failed to generate hiring analytics.' });
  }
});

export default router;
