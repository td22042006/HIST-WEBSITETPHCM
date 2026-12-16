const express = require('express');
const path = require('path');
const cors = require('cors');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const expressLayouts = require('express-ejs-layouts');

const config = require('./config/env');
require('./core/database'); // Initialize SQLite schema & seed data
require('./core/microsite'); // Initialize Microsite tables & seed data
const cloudSync = require('./core/cloudSync');
const upload = require('./middleware/upload');
const { attachLocals } = require('./middleware/auth');
const routes = require('./routes');

const app = express();
const ROOT_DIR = path.join(__dirname, '..');

app.set('trust proxy', 1);
app.set('view engine', 'ejs');
app.set('views', path.join(ROOT_DIR, 'src', 'views'));
app.use(expressLayouts);
app.set('layout', 'layouts/main');

app.use(cors());
app.use(compression());
app.use('/uploads/media', express.static(upload.uploadDir, { maxAge: '1d' }));
app.use(express.static(path.join(ROOT_DIR, 'public'), { maxAge: '1d' }));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(cookieParser());

app.use(session({
  name: 'lecolink_sid',
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 7 * 24 * 60 * 60 * 1000,
    httpOnly: true,
    sameSite: 'lax',
    secure: false
  }
}));

app.use(attachLocals);

// Trigger debounced Supabase Cloud sync after any mutating request finishes
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS') {
    res.on('finish', () => {
      if (cloudSync.isConfigured() && res.statusCode < 500) {
        cloudSync.scheduleSync(200);
      }
    });
  }
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    app: 'LECO-LINK HCMC',
    cloud: cloudSync.getStatus(),
    timestamp: new Date().toISOString()
  });
});

app.use('/', routes);

app.use((err, _req, res, _next) => {
  console.error('Server error:', err);
  if (res.headersSent) return;
  res.status(500).json({ success: false, message: err.message || 'Lỗi máy chủ nội bộ' });
});

if (require.main === module) {
  (async () => {
    await cloudSync.initAndRestore();
    const server = app.listen(config.port, () => {
      const cs = cloudSync.getStatus();
      console.log(`LECO-LINK server running at http://localhost:${config.port} [storage=${cs.mode}${cs.connected ? ':connected' : ''}]`);
      console.log(`Admin portal: http://localhost:${config.port}/admin`);
    });

    const gracefulShutdown = async (signal) => {
      console.log(`[server] Received ${signal}, flushing cloud DB sync...`);
      await cloudSync.flushNow(5000);
      server.close(() => process.exit(0));
    };
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  })().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = app;
