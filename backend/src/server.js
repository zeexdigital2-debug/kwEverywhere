const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const authMiddleware = require('./middleware/authMiddleware');
const { generalLimiter } = require('./middleware/rateLimiter');
const cookieParser = require('cookie-parser');
const path = require('path');
const connectDB = require('./config/db');

// Connect to MongoDB
connectDB();

// Routes
const keywordResearchRoutes = require('./routes/keywordResearchRoutes');
const keywordsFinderRoutes = require('./routes/keywordsFinderRoutes');
const localKeywordsRoutes = require('./routes/localKeywordsRoutes');
const domainMetricsRoutes = require('./routes/domainMetricsRoutes');
const userRoutes = require('./routes/userRoutes');
const historyRoutes = require('./routes/historyRoutes');
const adminAuthRoutes = require('./routes/adminAuthRoutes');
const adminTeamRoutes = require('./routes/adminTeamRoutes');
const adminRoutes = require('./routes/adminRoutes');
const contentRoutes = require('./routes/contentRoutes');
const googleAdsRoutes = require('./routes/googleAdsRoutes');
const extensionRoutes = require('./routes/extensionRoutes');

const app = express();

// Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, curl, server-to-server) or match allowed
    if (!origin) return callback(null, true);
    return callback(null, true); // dynamically allow requesting origin with credentials
  },
  credentials: true
}));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static uploads
const uploadStaticDir = process.env.VERCEL ? '/tmp/uploads' : path.join(__dirname, '../uploads');
app.use('/uploads', express.static(uploadStaticDir));

// Ensure MongoDB connection is attempted per request on serverless instances
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
  } catch (err) {
    // connectDB logs warnings and never throws
  }
  next();
});

// Public Content & Settings Routes
app.use('/api/content', contentRoutes);

// Admin Auth Routes (login, logout, verify, change-password)
app.use('/api/admin/auth', adminAuthRoutes);

// Admin Team Management Routes
app.use('/api/admin/team', adminTeamRoutes);

// Admin Management Routes (stats, articles, categories, media, users, settings)
app.use('/api/admin', adminRoutes);

// Apply general rate limit to all /api routes
app.use('/api/', generalLimiter);

// Root & health check
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'KW Everywhere API Server running live', timestamp: new Date().toISOString() });
});

app.get('/api', (req, res) => {
  res.json({ status: 'ok', message: 'KW Everywhere API Server running live', timestamp: new Date().toISOString() });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Protected API Routes
app.use('/api/user', authMiddleware, userRoutes);
app.use('/api/history', authMiddleware, historyRoutes);
app.use('/api/keyword-research', keywordResearchRoutes);
app.use('/api/keywords-finder', keywordsFinderRoutes);
app.use('/api/local-keywords', authMiddleware, localKeywordsRoutes);
app.use('/api/domain-metrics', authMiddleware, domainMetricsRoutes);

// Google Ads API Keyword Ideas Route
app.use('/api/keywords', googleAdsRoutes);
app.use('/api/keyword', googleAdsRoutes);

// Extension Routes (metrics & monitoring status)
app.use('/api/extension', extensionRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, error: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Route not found' });
});

const PORT = env.PORT;

if (require.main === module && !process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`🚀 SEO SaaS API Server running in ${env.NODE_ENV} mode on port ${PORT}`);
  });
}

module.exports = app;
