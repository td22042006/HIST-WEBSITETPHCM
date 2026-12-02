const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

module.exports = {
  port: parseInt(process.env.PORT, 10) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  sessionSecret: process.env.SESSION_SECRET || 'leco_link_hcmc_dev_secret_2026',
  defaultAdmin: {
    email: process.env.ADMIN_EMAIL || 'admin@lecolink.vn',
    password: process.env.ADMIN_PASSWORD || 'Admin@2026',
    fullName: process.env.ADMIN_NAME || 'Quản trị viên LECO-LINK'
  },
  google: {
    clientId: (process.env.GOOGLE_CLIENT_ID || '').trim(),
    clientSecret: (process.env.GOOGLE_CLIENT_SECRET || '').trim()
  },
  facebook: {
    appId: (process.env.FACEBOOK_APP_ID || '').trim(),
    appSecret: (process.env.FACEBOOK_APP_SECRET || '').trim()
  },
  baseUrl: (process.env.BASE_URL || '').trim()
};
