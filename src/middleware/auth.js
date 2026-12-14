const db = require('../core/database');
const config = require('../config/env');

exports.attachLocals = (req, res, next) => {
  res.locals.currentUser = req.session?.user || null;
  res.locals.currentVisitor = req.session?.visitor || null;
  res.locals.settings = db.getSettingsMap();
  const host = req.get('host') || 'hist-websitetphcm.onrender.com';
  const proto = host.includes('localhost') || host.includes('127.0.0.1')
    ? 'http'
    : (req.headers['x-forwarded-proto'] ? String(req.headers['x-forwarded-proto']).split(',')[0].trim() : 'https');
  const origin = config.baseUrl ? config.baseUrl.replace(/\/$/, '') : `${proto}://${host}`;
  res.locals.siteOrigin = origin;
  res.locals.canonicalUrl = `${origin}${req.path === '/' ? '/' : req.path}`;
  res.locals.googleSiteVerification = (res.locals.settings.google_site_verification || process.env.GOOGLE_SITE_VERIFICATION || '').trim();
  next();
};

// Cấp Thành phố: City Admin hoặc Editor
exports.ensureAdmin = (req, res, next) => {
  const user = req.session?.user;
  if (user && (user.role === 'admin' || user.role === 'editor')) {
    req.user = user;
    return next();
  }
  if (user && user.role === 'locality_admin' && user.locality_id) {
    return res.redirect(`/dia-phuong/${user.locality_id}/admin`);
  }
  if (user && user.role === 'merchant' && user.locality_id) {
    return res.redirect(`/dia-phuong/${user.locality_id}/merchant`);
  }
  if (req.originalUrl.startsWith('/api')) {
    return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập quản trị Thành phố.' });
  }
  return res.redirect(`/dang-nhap?next=${encodeURIComponent(req.originalUrl)}`);
};

exports.ensureSuperAdmin = (req, res, next) => {
  const user = req.session?.user;
  if (user && user.role === 'admin') {
    req.user = user;
    return next();
  }
  if (req.originalUrl.startsWith('/api')) {
    return res.status(403).json({ success: false, message: 'Chỉ Super Admin Thành phố mới có quyền quản lý tài khoản.' });
  }
  return res.redirect('/admin');
};

// Cấp Địa phương: Admin Thành phố (quản được hết) HOẶC Admin chính của đúng địa phương đó
exports.ensureLocalityAdmin = (req, res, next) => {
  const user = req.session?.user;
  const slug = req.params.slug;
  if (user && (user.role === 'admin' || (user.role === 'locality_admin' && user.locality_id === slug))) {
    req.user = user;
    return next();
  }
  if (user && user.role === 'locality_admin' && user.locality_id) {
    return res.redirect(`/dia-phuong/${user.locality_id}/admin`);
  }
  if (req.originalUrl.includes('/api/')) {
    return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập quyền Quản trị Địa phương.' });
  }
  return res.redirect(`/dang-nhap?next=${encodeURIComponent(req.originalUrl)}`);
};

// Kênh Chủ bán hàng: Merchant đúng địa phương (hoặc City/Locality Admin)
exports.ensureMerchant = (req, res, next) => {
  const user = req.session?.user;
  const slug = req.params.slug;
  if (user && (user.role === 'admin' || (user.role === 'merchant' && user.locality_id === slug))) {
    req.user = user;
    return next();
  }
  if (req.originalUrl.includes('/api/')) {
    return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập tài khoản Chủ bán hàng được cấp.' });
  }
  return res.redirect(`/dang-nhap?next=${encodeURIComponent(req.originalUrl)}`);
};

// Cổng Khách hàng Thành phố: Khách bắt buộc đăng nhập tại trang Thành phố trước khi vào xem các page nhỏ
exports.ensureCityVisitor = (req, res, next) => {
  if (req.session?.visitor || req.session?.user) {
    return next();
  }
  // Nếu request là API JSON
  if (req.originalUrl.includes('/api/')) {
    return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập tại cổng Thành phố LECO-LINK để sử dụng tính năng.' });
  }
  return res.redirect(`/dang-nhap?next=${encodeURIComponent(req.originalUrl)}`);
};

