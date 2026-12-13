import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import DatabaseSync from 'better-sqlite3';
import { CONFIG } from '../config.js';


const USE_SQLITE = true;
const SQLITE_FILE = path.join(CONFIG.DATA_DIR, 'smarthr.db');


export function hashPassword(password) {
  if (!password) return '';
  return crypto.createHash('sha256').update(password + CONFIG.SALT).digest('hex');
}


const DEFAULT_USERS = [
  {
    id: 'usr-admin-1',
    name: 'Karthik Raja',
    email: 'admin@smarthr.io',
    passwordHash: hashPassword('admin123'),
    role: 'admin',
    title: 'Lead Talent Partner & Admin',
    avatar: 'K',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr-admin-2',
    name: 'Karthik Raja',
    email: 'karthik.raja@gmail.com',
    passwordHash: hashPassword('admin123'),
    role: 'admin',
    title: 'Lead Talent Partner & Admin',
    avatar: 'K',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr-candidate-1',
    name: 'Priya Dharshini',
    email: 'user@smarthr.io',
    passwordHash: hashPassword('user123'),
    role: 'user',
    title: 'Senior Full Stack Candidate',
    avatar: 'P',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr-candidate-2',
    name: 'Priya Dharshini',
    email: 'priya.dharshini@gmail.com',
    passwordHash: hashPassword('user123'),
    role: 'user',
    title: 'Senior Full Stack Candidate',
    avatar: 'P',
    createdAt: new Date().toISOString()
  }
];

const DEFAULT_JOBS = [
  {
    id: 'job-1',
    title: 'Senior Full Stack Engineer',
    department: 'Engineering',
    location: 'Madurai, India',
    salaryRange: 'Rs 8L - 12L per annum',
    status: 'Active',
    experience: '5+ years',
    skillsRequired: ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'AWS'],
    description: 'Build scalable, production-grade web applications in a fast-paced AI startup environment.',
    postedDate: '2026-10-10',
    applicants: 24
  },
  {
    id: 'job-2',
    title: 'Machine Learning Engineer',
    department: 'AI/ML',
    location: 'Salem, India',
    salaryRange: 'Rs 15L - 22L per annum',
    status: 'Active',
    experience: '4+ years',
    skillsRequired: ['Python', 'TensorFlow', 'PyTorch', 'MLOps', 'LLMs'],
    description: 'Design and deploy large-scale ML models for talent intelligence and resume scoring.',
    postedDate: '2026-10-14',
    applicants: 18
  },
  {
    id: 'job-3',
    title: 'Product Designer (UX/UI)',
    department: 'Design',
    location: 'Trichy, India',
    salaryRange: 'Rs 6L - 10L per annum',
    status: 'Active',
    experience: '3+ years',
    skillsRequired: ['Figma', 'Design Systems', 'Prototyping', 'User Research'],
    description: 'Create intuitive, beautiful interfaces for our AI-powered recruitment platform.',
    postedDate: '2026-10-20',
    applicants: 31
  },
  {
    id: 'job-4',
    title: 'DevOps / Platform Engineer',
    department: 'Infrastructure',
    location: 'Coimbatore, India',
    salaryRange: 'Rs 10L - 15L per annum',
    status: 'Active',
    experience: '4+ years',
    skillsRequired: ['Kubernetes', 'Docker', 'CI/CD', 'Terraform', 'GCP'],
    description: 'Build and maintain the cloud infrastructure powering our AI platform.',
    postedDate: '2026-10-25',
    applicants: 12
  }
];

const DEFAULT_CANDIDATES = [
  {
    id: 'cand-1',
    name: 'Karthik Raja',
    email: 'karthik.raja@gmail.com',
    role: 'Senior Full Stack Engineer',
    location: 'Tirunelveli, India',
    stage: 'offer',
    targetJobId: 'job-1',
    matchScore: 94,
    experience: '6 years',
    education: 'B.E. Computer Science, Anna University',
    notes: 'Exceptional candidate — strong architectural thinking and excellent communication.',
    appliedDate: '2026-10-18',
    matchDetails: {
      matchedSkills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL'],
      missingSkills: ['AWS'],
      summary: 'Excellent match across all primary requirements.'
    }
  },
  {
    id: 'cand-2',
    name: 'Arun Kumar',
    email: 'arun.kumar@gmail.com',
    role: 'Machine Learning Engineer',
    location: 'Coimbatore, India',
    stage: 'technical_interview',
    targetJobId: 'job-2',
    matchScore: 89,
    experience: '5 years',
    education: 'M.E. Computer Science, PSG Tech',
    notes: 'Strong ML fundamentals. Needs to demonstrate LLM production experience.',
    appliedDate: '2026-10-20',
    matchDetails: {
      matchedSkills: ['Python', 'TensorFlow', 'PyTorch', 'MLOps'],
      missingSkills: ['LLMs'],
      summary: 'Very strong match with minor gaps in LLM production deployment.'
    }
  },
  {
    id: 'cand-3',
    name: 'Divya Lakshmi',
    email: 'divya.lakshmi@gmail.com',
    role: 'Product Designer',
    location: 'Chennai, India',
    stage: 'screen',
    targetJobId: 'job-3',
    matchScore: 76,
    experience: '4 years',
    education: 'B.Des, NIFT Chennai',
    notes: 'Great portfolio. Research skills need deeper evaluation.',
    appliedDate: '2026-10-22',
    matchDetails: {
      matchedSkills: ['Figma', 'Design Systems', 'Prototyping'],
      missingSkills: ['User Research'],
      summary: 'Good match for creative role, research experience to verify.'
    }
  },
  {
    id: 'cand-4',
    name: 'Suresh Babu',
    email: 'suresh.babu@gmail.com',
    role: 'DevOps Engineer',
    location: 'Madurai, India',
    stage: 'applied',
    targetJobId: 'job-4',
    matchScore: 82,
    experience: '5 years',
    education: 'B.Tech IT, NIT Trichy',
    notes: 'Solid infra experience. GCP certification would strengthen fit.',
    appliedDate: '2026-10-28',
    matchDetails: {
      matchedSkills: ['Kubernetes', 'Docker', 'CI/CD', 'Terraform'],
      missingSkills: ['GCP'],
      summary: 'Strong devops skillset, verify GCP depth.'
    }
  }
];

const DEFAULT_INTERVIEW_KITS = {
  'job-1': [
    { category: 'Architecture & System Design', q: 'How would you architect a real-time collaborative dashboard handling 50k concurrent websockets?', rubric: 'Looks for horizontal scaling, Redis PubSub, message queuing, and state synchronization.' },
    { category: 'Frontend Engineering (React)', q: 'Explain how you identify and fix unnecessary re-renders in a deep React component tree.', rubric: 'Mentions React Profiler, memoization strategies, state colocation, and compiler optimizations.' },
    { category: 'Backend & Database (Node/Postgres)', q: 'How do you design database indices for time-series audit logs without impacting write latency?', rubric: 'BRIN indices, partitioning, write buffers, and background archival.' }
  ],
  'job-2': [
    { category: 'MLOps & LLM Deployment', q: 'How do you mitigate hallucinations and maintain low latency in RAG pipelines?', rubric: 'Semantic chunking, re-ranking models, hybrid vector search, and token streaming.' },
    { category: 'Model Evaluation', q: 'What metrics do you use to evaluate resume-to-job semantic embeddings beyond cosine similarity?', rubric: 'NDCG, Mean Reciprocal Rank (MRR), and human validation benchmarks.' }
  ]
};

class Database {
  constructor() {
    this.sqlite = null;
    this.data = {
      users: [],
      jobs: [],
      candidates: [],
      applications: [],
      candidateProfiles: [],
      interviewKits: {},
      history: []
    };
    this.init();
  }

  init() {
    if (!fs.existsSync(CONFIG.DATA_DIR)) {
      fs.mkdirSync(CONFIG.DATA_DIR, { recursive: true });
    }

    if (USE_SQLITE) {
      this.initSqlite();
      return;
    }

    if (fs.existsSync(CONFIG.DB_FILE)) {
      try {
        const raw = fs.readFileSync(CONFIG.DB_FILE, 'utf8');
        this.data = JSON.parse(raw);
        if (!Array.isArray(this.data.users)) this.data.users = DEFAULT_USERS;
        if (!Array.isArray(this.data.jobs)) this.data.jobs = DEFAULT_JOBS;
        if (!Array.isArray(this.data.candidates)) this.data.candidates = DEFAULT_CANDIDATES;
        if (!Array.isArray(this.data.applications)) this.data.applications = [];
        if (!Array.isArray(this.data.candidateProfiles)) this.data.candidateProfiles = [];
        if (!this.data.interviewKits) this.data.interviewKits = DEFAULT_INTERVIEW_KITS;
        if (!Array.isArray(this.data.history)) this.data.history = [];
      } catch (err) {
        console.error('Failed to parse existing DB file. Re-initializing with defaults.', err);
        this.resetDefaults();
      }
    } else {
      this.resetDefaults();
    }
  }

  
  initSqlite() {
    this.sqlite = new DatabaseSync(SQLITE_FILE);
    this.sqlite.pragma('journal_mode = WAL');

    this.sqlite.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT,
        email TEXT,
        passwordHash TEXT,
        role TEXT,
        title TEXT,
        avatar TEXT,
        createdAt TEXT
      );
      CREATE TABLE IF NOT EXISTS jobs (
        id TEXT PRIMARY KEY,
        title TEXT,
        department TEXT,
        location TEXT,
        salaryRange TEXT,
        status TEXT,
        experience TEXT,
        skillsRequired TEXT,
        description TEXT,
        postedDate TEXT,
        applicants INTEGER DEFAULT 0,
        sortOrder INTEGER DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS candidates (
        id TEXT PRIMARY KEY,
        name TEXT,
        email TEXT,
        role TEXT,
        location TEXT,
        stage TEXT,
        targetJobId TEXT,
        matchScore INTEGER DEFAULT 75,
        experience TEXT,
        education TEXT,
        notes TEXT,
        appliedDate TEXT,
        matchDetails TEXT,
        sortOrder INTEGER DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS applications (
        id TEXT PRIMARY KEY,
        userId TEXT,
        jobId TEXT,
        appliedDate TEXT,
        status TEXT
      );
      CREATE TABLE IF NOT EXISTS candidate_profiles (
        userId TEXT PRIMARY KEY,
        profileJson TEXT NOT NULL DEFAULT '{}',
        resumeName TEXT,
        resumeType TEXT,
        resumeData TEXT,
        updatedAt TEXT
      );
      CREATE TABLE IF NOT EXISTS interview_kits (
        jobId TEXT PRIMARY KEY,
        questions TEXT
      );
      CREATE TABLE IF NOT EXISTS history (
        id TEXT PRIMARY KEY,
        date TEXT,
        jobTitle TEXT,
        files INTEGER DEFAULT 0,
        details TEXT,
        sortOrder INTEGER DEFAULT 0
      );
    `);

    const userCount = this.sqlite.prepare('SELECT COUNT(*) AS count FROM users').get().count;
    const jobCount = this.sqlite.prepare('SELECT COUNT(*) AS count FROM jobs').get().count;
    const candCount = this.sqlite.prepare('SELECT COUNT(*) AS count FROM candidates').get().count;

    if (userCount === 0 && jobCount === 0 && candCount === 0) {
      this.importInitialDataToSqlite();
    }
  }

  
  importInitialDataToSqlite() {
    let seed = {
      users: DEFAULT_USERS,
      jobs: DEFAULT_JOBS,
      candidates: DEFAULT_CANDIDATES,
      applications: [
        {
          id: 'app-1',
          userId: 'usr-candidate-1',
          jobId: 'job-1',
          appliedDate: '2026-10-18',
          status: 'Offer Extended'
        }
      ],
      candidateProfiles: [],
      interviewKits: DEFAULT_INTERVIEW_KITS,
      history: [],
      candidateProfiles: []
    };

    if (fs.existsSync(CONFIG.DB_FILE)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(CONFIG.DB_FILE, 'utf8'));
        seed = {
          users: Array.isArray(parsed.users) ? parsed.users : seed.users,
          jobs: Array.isArray(parsed.jobs) ? parsed.jobs : seed.jobs,
          candidates: Array.isArray(parsed.candidates) ? parsed.candidates : seed.candidates,
          applications: Array.isArray(parsed.applications) ? parsed.applications : seed.applications,
          interviewKits: parsed.interviewKits || seed.interviewKits,
          history: Array.isArray(parsed.history) ? parsed.history : []
        };
      } catch (err) {
        console.error('Failed to read smarthr_db.json for import, using defaults:', err);
      }
    }

    const insertUser = this.sqlite.prepare(`
      INSERT OR IGNORE INTO users (id, name, email, passwordHash, role, title, avatar, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertJob = this.sqlite.prepare(`
      INSERT OR IGNORE INTO jobs (id, title, department, location, salaryRange, status, experience, skillsRequired, description, postedDate, applicants, sortOrder)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertCand = this.sqlite.prepare(`
      INSERT OR IGNORE INTO candidates (id, name, email, role, location, stage, targetJobId, matchScore, experience, education, notes, appliedDate, matchDetails, sortOrder)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertApp = this.sqlite.prepare(`
      INSERT OR IGNORE INTO applications (id, userId, jobId, appliedDate, status)
      VALUES (?, ?, ?, ?, ?)
    `);
    const insertKit = this.sqlite.prepare(`
      INSERT OR IGNORE INTO interview_kits (jobId, questions)
      VALUES (?, ?)
    `);
    const insertHistory = this.sqlite.prepare(`
      INSERT OR IGNORE INTO history (id, date, jobTitle, files, details, sortOrder)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const runImport = this.sqlite.transaction(() => {
      seed.users.forEach(u => {
        insertUser.run(u.id, u.name || '', u.email || '', u.passwordHash || '', u.role || 'user', u.title || '', u.avatar || '', u.createdAt || new Date().toISOString());
      });
      seed.jobs.forEach((j, idx) => {
        insertJob.run(j.id, j.title || '', j.department || '', j.location || '', j.salaryRange || '', j.status || 'Active', j.experience || '', JSON.stringify(j.skillsRequired || []), j.description || '', j.postedDate || '', j.applicants ?? 0, idx);
      });
      seed.candidates.forEach((c, idx) => {
        insertCand.run(c.id, c.name || '', c.email || '', c.role || '', c.location || '', c.stage || 'applied', c.targetJobId || '', c.matchScore ?? 75, c.experience || '', c.education || '', c.notes || '', c.appliedDate || '', JSON.stringify(c.matchDetails || {}), idx);
      });
      seed.applications.forEach(a => {
        insertApp.run(a.id, a.userId || '', a.jobId || '', a.appliedDate || '', a.status || 'Application Submitted');
      });
      Object.entries(seed.interviewKits).forEach(([jobId, questions]) => {
        insertKit.run(jobId, JSON.stringify(questions || []));
      });
      seed.history.forEach((h, idx) => {
        insertHistory.run(h.id, h.date || '', h.jobTitle || '', h.files ?? 0, h.details || '', idx);
      });
    });

    runImport();
  }


  formatJobRow(row) {
    if (!row) return null;
    let skillsRequired = [];
    try { skillsRequired = JSON.parse(row.skillsRequired || '[]'); } catch { skillsRequired = []; }
    return {
      id: row.id,
      title: row.title,
      department: row.department,
      location: row.location,
      salaryRange: row.salaryRange,
      status: row.status,
      experience: row.experience,
      skillsRequired,
      description: row.description,
      postedDate: row.postedDate,
      applicants: row.applicants
    };
  }

  
  formatCandidateRow(row) {
    if (!row) return null;
    let matchDetails = {};
    try { matchDetails = JSON.parse(row.matchDetails || '{}'); } catch { matchDetails = {}; }
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      location: row.location,
      stage: row.stage,
      targetJobId: row.targetJobId,
      matchScore: row.matchScore,
      experience: row.experience,
      education: row.education,
      notes: row.notes,
      appliedDate: row.appliedDate,
      matchDetails
    };
  }

  resetDefaults() {
    this.data = {
      users: DEFAULT_USERS,
      jobs: DEFAULT_JOBS,
      candidates: DEFAULT_CANDIDATES,
      applications: [
        {
          id: 'app-1',
          userId: 'usr-candidate-1',
          jobId: 'job-1',
          appliedDate: '2026-10-18',
          status: 'Offer Extended'
        }
      ],
      interviewKits: DEFAULT_INTERVIEW_KITS,
      history: [],
      candidateProfiles: []
    };
    this.save();
  }

  save() {
    try {
      fs.writeFileSync(CONFIG.DB_FILE, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (err) {
      console.error('Failed to save DB file:', err);
    }
  }

 
  
  findUserByEmail(email) {
    if (!email) return null;
    const clean = email.trim().toLowerCase();
    if (USE_SQLITE) {
      return this.sqlite.prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(clean) || null;
    }
    return this.data.users.find(u => u.email.toLowerCase() === clean);
  }

  findUserById(id) {
    if (USE_SQLITE) {
      return this.sqlite.prepare('SELECT * FROM users WHERE id = ?').get(id) || null;
    }
    return this.data.users.find(u => u.id === id);
  }

  createUser(userData) {
    const newUser = {
      id: `usr-${Date.now()}`,
      createdAt: new Date().toISOString(),
      ...userData
    };
    if (USE_SQLITE) {
      this.sqlite.prepare(`
        INSERT INTO users (id, name, email, passwordHash, role, title, avatar, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(newUser.id, newUser.name || '', newUser.email || '', newUser.passwordHash || '', newUser.role || 'user', newUser.title || '', newUser.avatar || '', newUser.createdAt);
      return newUser;
    }
    this.data.users.push(newUser);
    this.save();
    return newUser;
  }

  updateUser(id, updates) {
    if (USE_SQLITE) {
      const existing = this.findUserById(id);
      if (!existing) return null;
      const merged = { ...existing, ...updates };
      this.sqlite.prepare(`
        UPDATE users SET name = ?, email = ?, passwordHash = ?, role = ?, title = ?, avatar = ? WHERE id = ?
      `).run(merged.name || '', merged.email || '', merged.passwordHash || '', merged.role || 'user', merged.title || '', merged.avatar || '', id);
      return merged;
    }
    const index = this.data.users.findIndex(u => u.id === id);
    if (index === -1) return null;
    this.data.users[index] = { ...this.data.users[index], ...updates };
    this.save();
    return this.data.users[index];
  }

  getCandidateProfile(userId) {
    let row;
    if (USE_SQLITE) {
      row = this.sqlite.prepare('SELECT * FROM candidate_profiles WHERE userId = ?').get(userId);
    } else {
      row = this.data.candidateProfiles.find(profile => profile.userId === userId);
    }

    if (!row) {
      return { profile: {}, resume: null, updatedAt: null };
    }

    let profile = {};
    try {
      profile = JSON.parse(row.profileJson || '{}');
    } catch (err) {
      console.error('Unable to parse candidate profile:', err);
    }

    return {
      profile,
      resume: row.resumeName ? {
        name: row.resumeName,
        type: row.resumeType,
        data: row.resumeData
      } : null,
      updatedAt: row.updatedAt || null
    };
  }

  saveCandidateProfile(userId, profile) {
    const current = this.getCandidateProfile(userId);
    const updatedAt = new Date().toISOString();
    const record = {
      userId,
      profileJson: JSON.stringify(profile),
      resumeName: current.resume?.name || null,
      resumeType: current.resume?.type || null,
      resumeData: current.resume?.data || null,
      updatedAt
    };

    if (USE_SQLITE) {
      this.sqlite.prepare(`
        INSERT INTO candidate_profiles (userId, profileJson, resumeName, resumeType, resumeData, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(userId) DO UPDATE SET
          profileJson = excluded.profileJson,
          updatedAt = excluded.updatedAt
      `).run(record.userId, record.profileJson, record.resumeName, record.resumeType, record.resumeData, record.updatedAt);
    } else {
      const index = this.data.candidateProfiles.findIndex(item => item.userId === userId);
      if (index === -1) this.data.candidateProfiles.push(record);
      else this.data.candidateProfiles[index] = { ...this.data.candidateProfiles[index], ...record };
      this.save();
    }

    return this.getCandidateProfile(userId);
  }

  saveCandidateResume(userId, resume) {
    const current = this.getCandidateProfile(userId);
    const updatedAt = new Date().toISOString();
    const record = {
      userId,
      profileJson: JSON.stringify(current.profile),
      resumeName: resume.name,
      resumeType: resume.type,
      resumeData: resume.data,
      updatedAt
    };

    if (USE_SQLITE) {
      this.sqlite.prepare(`
        INSERT INTO candidate_profiles (userId, profileJson, resumeName, resumeType, resumeData, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(userId) DO UPDATE SET
          resumeName = excluded.resumeName,
          resumeType = excluded.resumeType,
          resumeData = excluded.resumeData,
          updatedAt = excluded.updatedAt
      `).run(record.userId, record.profileJson, record.resumeName, record.resumeType, record.resumeData, record.updatedAt);
    } else {
      const index = this.data.candidateProfiles.findIndex(item => item.userId === userId);
      if (index === -1) this.data.candidateProfiles.push(record);
      else this.data.candidateProfiles[index] = { ...this.data.candidateProfiles[index], ...record };
      this.save();
    }

    return this.getCandidateProfile(userId);
  }

  
  getJobs() {
    if (USE_SQLITE) {
      return this.sqlite.prepare('SELECT * FROM jobs ORDER BY sortOrder ASC').all().map(r => this.formatJobRow(r));
    }
    return this.data.jobs;
  }

  getJobById(id) {
    if (USE_SQLITE) {
      return this.formatJobRow(this.sqlite.prepare('SELECT * FROM jobs WHERE id = ?').get(id));
    }
    return this.data.jobs.find(j => j.id === id);
  }

  createJob(jobData) {
    const newJob = {
      id: `job-${Date.now()}`,
      status: 'Active',
      postedDate: new Date().toISOString().split('T')[0],
      applicants: 0,
      skillsRequired: [],
      ...jobData
    };
    if (USE_SQLITE) {
      const minRow = this.sqlite.prepare('SELECT COALESCE(MIN(sortOrder), 0) AS minOrder FROM jobs').get();
      const nextOrder = minRow.minOrder - 1;
      this.sqlite.prepare(`
        INSERT INTO jobs (id, title, department, location, salaryRange, status, experience, skillsRequired, description, postedDate, applicants, sortOrder)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(newJob.id, newJob.title || '', newJob.department || '', newJob.location || '', newJob.salaryRange || '', newJob.status, newJob.experience || '', JSON.stringify(newJob.skillsRequired || []), newJob.description || '', newJob.postedDate, newJob.applicants, nextOrder);
      return newJob;
    }
    this.data.jobs.unshift(newJob);
    this.save();
    return newJob;
  }

  updateJob(id, updates) {
    if (USE_SQLITE) {
      const existing = this.getJobById(id);
      if (!existing) return null;
      const merged = { ...existing, ...updates };
      this.sqlite.prepare(`
        UPDATE jobs SET title = ?, department = ?, location = ?, salaryRange = ?, status = ?, experience = ?, skillsRequired = ?, description = ?, postedDate = ?, applicants = ? WHERE id = ?
      `).run(merged.title || '', merged.department || '', merged.location || '', merged.salaryRange || '', merged.status || 'Active', merged.experience || '', JSON.stringify(merged.skillsRequired || []), merged.description || '', merged.postedDate || '', merged.applicants ?? 0, id);
      return merged;
    }
    const index = this.data.jobs.findIndex(j => j.id === id);
    if (index === -1) return null;
    this.data.jobs[index] = { ...this.data.jobs[index], ...updates };
    this.save();
    return this.data.jobs[index];
  }

  deleteJob(id) {
    if (USE_SQLITE) {
      const info = this.sqlite.prepare('DELETE FROM jobs WHERE id = ?').run(id);
      return info.changes > 0;
    }
    const initialLength = this.data.jobs.length;
    this.data.jobs = this.data.jobs.filter(j => j.id !== id);
    if (this.data.jobs.length !== initialLength) {
      this.save();
      return true;
    }
    return false;
  }

  incrementJobApplicant(jobId) {
    if (USE_SQLITE) {
      this.sqlite.prepare('UPDATE jobs SET applicants = COALESCE(applicants, 0) + 1 WHERE id = ?').run(jobId);
      return;
    }
    const job = this.getJobById(jobId);
    if (job) {
      job.applicants = (job.applicants || 0) + 1;
      this.save();
    }
  }

  
  getCandidates() {
    if (USE_SQLITE) {
      return this.sqlite.prepare('SELECT * FROM candidates ORDER BY sortOrder ASC').all().map(r => this.formatCandidateRow(r));
    }
    return this.data.candidates;
  }

  getCandidateById(id) {
    if (USE_SQLITE) {
      return this.formatCandidateRow(this.sqlite.prepare('SELECT * FROM candidates WHERE id = ?').get(id));
    }
    return this.data.candidates.find(c => c.id === id);
  }

  createCandidate(candData) {
    const { skipApplicantIncrement, ...restCandData } = candData;
    const newCand = {
      id: `cand-${Date.now()}`,
      stage: 'screen',
      appliedDate: new Date().toISOString().split('T')[0],
      matchScore: restCandData.matchScore || 75,
      ...restCandData
    };
    if (USE_SQLITE) {
      const minRow = this.sqlite.prepare('SELECT COALESCE(MIN(sortOrder), 0) AS minOrder FROM candidates').get();
      const nextOrder = minRow.minOrder - 1;
      this.sqlite.prepare(`
        INSERT INTO candidates (id, name, email, role, location, stage, targetJobId, matchScore, experience, education, notes, appliedDate, matchDetails, sortOrder)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(newCand.id, newCand.name || '', newCand.email || '', newCand.role || '', newCand.location || '', newCand.stage, newCand.targetJobId || '', newCand.matchScore, newCand.experience || '', newCand.education || '', newCand.notes || '', newCand.appliedDate, JSON.stringify(newCand.matchDetails || {}), nextOrder);
      if (newCand.targetJobId && !skipApplicantIncrement) {
        this.incrementJobApplicant(newCand.targetJobId);
      }
      return newCand;
    }
    this.data.candidates.unshift(newCand);
    if (newCand.targetJobId && !skipApplicantIncrement) {
      this.incrementJobApplicant(newCand.targetJobId);
    }
    this.save();
    return newCand;
  }

  updateCandidate(id, updates) {
    if (USE_SQLITE) {
      const existing = this.getCandidateById(id);
      if (!existing) return null;
      const merged = { ...existing, ...updates };
      this.sqlite.prepare(`
        UPDATE candidates SET name = ?, email = ?, role = ?, location = ?, stage = ?, targetJobId = ?, matchScore = ?, experience = ?, education = ?, notes = ?, appliedDate = ?, matchDetails = ? WHERE id = ?
      `).run(merged.name || '', merged.email || '', merged.role || '', merged.location || '', merged.stage || 'applied', merged.targetJobId || '', merged.matchScore ?? 75, merged.experience || '', merged.education || '', merged.notes || '', merged.appliedDate || '', JSON.stringify(merged.matchDetails || {}), id);
      return merged;
    }
    const index = this.data.candidates.findIndex(c => c.id === id);
    if (index === -1) return null;
    this.data.candidates[index] = { ...this.data.candidates[index], ...updates };
    this.save();
    return this.data.candidates[index];
  }

  deleteCandidate(id) {
    if (USE_SQLITE) {
      const info = this.sqlite.prepare('DELETE FROM candidates WHERE id = ?').run(id);
      return info.changes > 0;
    }
    const initialLength = this.data.candidates.length;
    this.data.candidates = this.data.candidates.filter(c => c.id !== id);
    if (this.data.candidates.length !== initialLength) {
      this.save();
      return true;
    }
    return false;
  }


  getUserApplications(userId) {
    if (USE_SQLITE) {
      return this.sqlite.prepare('SELECT * FROM applications WHERE userId = ?').all(userId);
    }
    return this.data.applications.filter(a => a.userId === userId);
  }

  createApplication(userId, jobId) {
    if (USE_SQLITE) {
      const existing = this.sqlite.prepare('SELECT * FROM applications WHERE userId = ? AND jobId = ?').get(userId, jobId);
      if (existing) return existing;
      const newApp = {
        id: `app-${Date.now()}`,
        userId,
        jobId,
        appliedDate: new Date().toISOString().split('T')[0],
        status: 'Application Submitted'
      };
      this.sqlite.prepare(`
        INSERT INTO applications (id, userId, jobId, appliedDate, status)
        VALUES (?, ?, ?, ?, ?)
      `).run(newApp.id, newApp.userId, newApp.jobId, newApp.appliedDate, newApp.status);
      this.incrementJobApplicant(jobId);
      return newApp;
    }

    const existing = this.data.applications.find(a => a.userId === userId && a.jobId === jobId);
    if (existing) return existing;

    const newApp = {
      id: `app-${Date.now()}`,
      userId,
      jobId,
      appliedDate: new Date().toISOString().split('T')[0],
      status: 'Application Submitted'
    };
    this.data.applications.push(newApp);
    this.incrementJobApplicant(jobId);
    this.save();
    return newApp;
  }

  updateApplicationStatus(id, status) {
    if (USE_SQLITE) {
      const result = this.sqlite.prepare('UPDATE applications SET status = ? WHERE id = ?').run(status, id);
      return result.changes > 0;
    }
    const application = this.data.applications.find(item => item.id === id);
    if (!application) return false;
    application.status = status;
    this.save();
    return true;
  }

  
  getInterviewKit(jobId) {
    if (USE_SQLITE) {
      const row = this.sqlite.prepare('SELECT questions FROM interview_kits WHERE jobId = ?').get(jobId);
      if (!row) return null;
      try { return JSON.parse(row.questions); } catch { return null; }
    }
    return this.data.interviewKits[jobId] || null;
  }

  saveInterviewKit(jobId, questions) {
    if (USE_SQLITE) {
      this.sqlite.prepare(`
        INSERT INTO interview_kits (jobId, questions) VALUES (?, ?)
        ON CONFLICT(jobId) DO UPDATE SET questions = excluded.questions
      `).run(jobId, JSON.stringify(questions || []));
      return questions;
    }
    this.data.interviewKits[jobId] = questions;
    this.save();
    return questions;
  }

  
  getHistory() {
    if (USE_SQLITE) {
      return this.sqlite.prepare('SELECT id, date, jobTitle, files, details FROM history ORDER BY sortOrder ASC').all();
    }
    return this.data.history || [];
  }

  addHistory(entry) {
    const newItem = {
      id: entry.id || `hist-${Date.now()}`,
      date: entry.date || new Date().toISOString().split('T')[0],
      jobTitle: entry.jobTitle || 'Untitled',
      files: entry.files ?? 0,
      details: entry.details || ''
    };
    if (USE_SQLITE) {
      const minRow = this.sqlite.prepare('SELECT COALESCE(MIN(sortOrder), 0) AS minOrder FROM history').get();
      const nextOrder = minRow.minOrder - 1;
      this.sqlite.prepare(`
        INSERT INTO history (id, date, jobTitle, files, details, sortOrder)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(newItem.id, newItem.date, newItem.jobTitle, newItem.files, newItem.details, nextOrder);
      return newItem;
    }
    if (!Array.isArray(this.data.history)) {
      this.data.history = [];
    }
    this.data.history.unshift(newItem);
    this.save();
    return newItem;
  }

  deleteHistory(id) {
    if (USE_SQLITE) {
      const info = this.sqlite.prepare('DELETE FROM history WHERE id = ?').run(id);
      return info.changes > 0;
    }
    if (!Array.isArray(this.data.history)) return false;
    const initialLength = this.data.history.length;
    this.data.history = this.data.history.filter(item => item.id !== id);
    if (this.data.history.length !== initialLength) {
      this.save();
      return true;
    }
    return false;
  }

  clearHistory() {
    if (USE_SQLITE) {
      this.sqlite.prepare('DELETE FROM history').run();
      return;
    }
    this.data.history = [];
    this.save();
  }
}

export const db = new Database();
