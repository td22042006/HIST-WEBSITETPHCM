const db = require('../core/database');

exports.attachLocals = (req, res, next) => {
  res.locals.currentUser = req.session?.user || null;
  res.locals.settings = db.getSettingsMap();
  next();
};

exports.ensureAdmin = (req, res, next) => {
  const user = req.session?.user;
  if (user && (user.role === 'admin' || user.role === 'editor')) {
    req.user = user;
    return next();
  }
  if (req.originalUrl.startsWith('/api')) {
    return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập quản trị.' });
  }
  return res.redirect('/admin/login?error=auth_required');
};

exports.ensureSuperAdmin = (req, res, next) => {
  const user = req.session?.user;
  if (user && user.role === 'admin') {
    req.user = user;
    return next();
  }
  if (req.originalUrl.startsWith('/api')) {
    return res.status(403).json({ success: false, message: 'Chỉ Super Admin mới có quyền quản lý tài khoản.' });
  }
  return res.redirect('/admin');
};
