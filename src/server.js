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

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', app: 'LECO-LINK HCMC', timestamp: new Date().toISOString() });
});

app.use('/', routes);

app.use((err, _req, res, _next) => {
  console.error('Server error:', err);
  if (res.headersSent) return;
  res.status(500).json({ success: false, message: err.message || 'Lỗi máy chủ nội bộ' });
});

if (require.main === module) {
  app.listen(config.port, () => {
    console.log(`LECO-LINK server running at http://localhost:${config.port}`);
    console.log(`Admin portal: http://localhost:${config.port}/admin`);
  });
}

module.exports = app;
