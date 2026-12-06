import express from 'express';
import cors from 'cors';
import { CONFIG } from './config.js';

// Route handlers
import authRoutes from './routes/authRoutes.js';
import jobRoutes from './routes/jobRoutes.js';
import candidateRoutes from './routes/candidateRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import historyRoutes from './routes/historyRoutes.js';
import candidateProfileRoutes from './routes/candidateProfileRoutes.js';

// Auth middleware to check token
import { checkToken, requireRole } from './middleware/auth.js';

const app = express();

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));


app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} (${duration}ms)`);
  });
  next();
});


app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    version: '1.0.0',
    service: 'SmartHR Recruiter Backend API',
    timestamp: new Date().toISOString()
  });
});


// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/jobs', checkToken, jobRoutes);
app.use('/api/candidates', checkToken, requireRole('admin', 'recruiter'), candidateRoutes);
app.use('/api/applications', checkToken, applicationRoutes);
app.use('/api/candidate-profile', checkToken, requireRole('user', 'candidate'), candidateProfileRoutes);
app.use('/api/ai', checkToken, requireRole('admin', 'recruiter'), aiRoutes);
app.use('/api/analytics', checkToken, requireRole('admin', 'recruiter'), analyticsRoutes);
app.use('/api/history', checkToken, requireRole('admin', 'recruiter'), historyRoutes);


app.use('/api/*', (req, res) => {
  res.status(404).json({ error: `Endpoint ${req.method} ${req.originalUrl} not found.` });
});


app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' ? { stack: err.stack } : {})
  });
});


const server = app.listen(CONFIG.PORT, () => {
  console.log(`\n======================================================`);
  console.log(`🚀 SmartHR Recruiter Backend API is LIVE!`);
  console.log(`📍 Endpoint: http://localhost:${CONFIG.PORT}/api`);
  console.log(`🩺 Health:   http://localhost:${CONFIG.PORT}/api/health`);
  console.log(`======================================================\n`);
});

export default app;
