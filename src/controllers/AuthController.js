const bcrypt = require('bcryptjs');
const db = require('../core/database');

function getRedirectByRole(user, nextUrl) {
  if (nextUrl && nextUrl.startsWith('/') && !nextUrl.startsWith('//')) {
    if (user.role === 'admin') return nextUrl;
    if (user.role === 'locality_admin' && user.locality_id && nextUrl.startsWith(`/dia-phuong/${user.locality_id}/admin`)) return nextUrl;
    if (user.role === 'merchant' && user.locality_id && nextUrl.startsWith(`/dia-phuong/${user.locality_id}/merchant`)) return nextUrl;
  }
  if (user.role === 'locality_admin' && user.locality_id) {
    return `/dia-phuong/${user.locality_id}/admin`;
  }
  if (user.role === 'merchant' && user.locality_id) {
    return `/dia-phuong/${user.locality_id}/merchant`;
  }
  return '/admin';
}

const AuthController = {
  loginPage: (req, res) => {
    const nextUrl = req.query.next || '';
    if (req.session?.user) {
      return res.redirect(getRedirectByRole(req.session.user, nextUrl));
    }
    const ERROR_MAP = {
      auth_required: 'Vui lòng đăng nhập để truy cập trang Quản trị / Kênh bán hàng.',
      invalid_credentials: 'Email/SĐT hoặc mật khẩu không chính xác.',
      inactive: 'Tài khoản này đã bị tạm khóa.',
      fill_fields: 'Vui lòng nhập đầy đủ thông tin đăng nhập.'
    };
    const rawError = req.query.error || '';
    const params = new URLSearchParams();
    if (nextUrl) params.set('next', nextUrl);
    if (rawError) params.set('error', ERROR_MAP[rawError] || rawError);
    const qs = params.toString();
    return res.redirect(`/dang-nhap${qs ? '?' + qs : ''}`);
  },

  handleLogin: (req, res) => {
    const email = (req.body?.email || '').trim().toLowerCase();
    const password = req.body?.password || '';
    const nextUrl = req.body?.next || '';
    const isAjax = req.xhr || (req.headers.accept || '').includes('application/json');

    if (!email || !password) {
      if (isAjax) return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ email và mật khẩu.' });
      return res.redirect('/admin/login?error=fill_fields');
    }

    const user = db.get('SELECT * FROM users WHERE lower(email) = ?', [email]);
    if (!user || !bcrypt.compareSync(password, user.password)) {
      if (isAjax) return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không chính xác.' });
      return res.redirect('/admin/login?error=invalid_credentials');
    }

    if (!user.is_active) {
      if (isAjax) return res.status(403).json({ success: false, message: 'Tài khoản này đã bị tạm khóa.' });
      return res.redirect('/admin/login?error=inactive');
    }

    req.session.user = {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      locality_id: user.locality_id || '',
      merchant_status: user.merchant_status || 'none',
      shop_name: user.shop_name || '',
      avatar: user.avatar
    };

    const target = getRedirectByRole(req.session.user, nextUrl);
    if (isAjax) {
      return res.json({ success: true, redirect: target });
    }
    return res.redirect(target);
  },

  logout: (req, res) => {
    req.session.destroy(() => {
      res.clearCookie('lecolink_sid');
      res.redirect('/');
    });
  }
};

module.exports = AuthController;
