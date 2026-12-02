const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const config = require('../config/env');
const db = require('../core/database');
const microsite = require('../core/microsite');

function getOAuthCallbackUrl(req, provider) {
  const host = req.get('host') || 'localhost:3000';
  if (host.includes('localhost') || host.includes('127.0.0.1')) {
    return `http://${host}/auth/${provider}/callback`;
  }
  const base = config.baseUrl ? config.baseUrl.replace(/\/$/, '') : `https://${host}`;
  return `${base}/auth/${provider}/callback`;
}

const HomeController = {
  index: (_req, res) => {
    const siteData = db.getPublicSiteData();
    res.render('home/index', {
      layout: 'layouts/main',
      activePage: 'home',
      title: `${siteData.settings.brand_name || 'LECO-LINK'} — ${siteData.settings.hero_title_highlight || 'LOCAL ECOSYSTEM LINK'}`,
      siteData
    });
  },

  ocopList: (req, res) => {
    const siteData = db.getPublicSiteData();
    const q = (req.query.q || '').trim().toLowerCase();
    const starsFilter = req.query.stars || 'all';

    let products = siteData.ocopProducts;
    if (q) {
      products = products.filter((p) =>
        p.name.toLowerCase().includes(q) ||
        p.origin.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
      );
    }
    if (starsFilter !== 'all') {
      const sNum = parseInt(starsFilter, 10);
      if (!Number.isNaN(sNum)) {
        products = products.filter((p) => p.stars === sNum);
      }
    }

    res.render('pages/ocop', {
      layout: 'layouts/main',
      activePage: 'ocop',
      title: `Sản phẩm OCOP — ${siteData.settings.brand_name || 'LECO-LINK'}`,
      siteData,
      products,
      q: req.query.q || '',
      starsFilter
    });
  },

  ocopDetail: (req, res) => {
    const siteData = db.getPublicSiteData();
    const product = siteData.ocopProducts.find((p) => p.id === req.params.id);
    if (!product) {
      return res.redirect('/ocop');
    }
    const related = siteData.ocopProducts.filter((p) => p.id !== product.id).slice(0, 3);
    res.render('pages/ocop_detail', {
      layout: 'layouts/main',
      activePage: 'ocop',
      title: `${product.name} — OCOP TP.HCM`,
      siteData,
      product,
      related
    });
  },

  localitiesList: (req, res) => {
    const siteData = db.getPublicSiteData();
    const q = (req.query.q || '').trim().toLowerCase();
    const catFilter = req.query.category || 'all';
    const categories = Array.from(new Set(siteData.localities.map((l) => l.category).filter(Boolean)));

    let localities = siteData.localities;
    if (q) {
      localities = localities.filter((l) =>
        l.name.toLowerCase().includes(q) ||
        l.area.toLowerCase().includes(q) ||
        (l.description || '').toLowerCase().includes(q)
      );
    }
    if (catFilter !== 'all') {
      localities = localities.filter((l) => l.category === catFilter);
    }

    res.render('pages/localities', {
      layout: 'layouts/main',
      activePage: 'localities',
      title: `Địa phương Du lịch — ${siteData.settings.brand_name || 'LECO-LINK'}`,
      siteData,
      localities,
      categories,
      q: req.query.q || '',
      catFilter
    });
  },

  localityDetail: (req, res) => {
    const siteData = db.getPublicSiteData();
    const locality = siteData.localities.find((l) => l.id === req.params.id);
    if (!locality) {
      return res.redirect('/dia-phuong');
    }
    if (locality.external_url && /^https?:\/\//i.test(locality.external_url)) {
      return res.redirect(locality.external_url);
    }
    return res.redirect(`/dia-phuong/${locality.id}/`);
  },

  mapPage: (_req, res) => {
    const siteData = db.getPublicSiteData();
    res.render('pages/map', {
      layout: 'layouts/main',
      activePage: 'map',
      title: `Bản đồ TP.HCM — ${siteData.settings.brand_name || 'LECO-LINK'}`,
      siteData
    });
  },

  newsList: (req, res) => {
    const siteData = db.getPublicSiteData();
    const q = (req.query.q || '').trim().toLowerCase();
    let articles = siteData.newsArticles;
    if (q) {
      articles = articles.filter((a) =>
        a.title.toLowerCase().includes(q) ||
        (a.excerpt || '').toLowerCase().includes(q) ||
        (a.content || '').toLowerCase().includes(q)
      );
    }
    res.render('pages/news', {
      layout: 'layouts/main',
      activePage: 'news',
      title: `Tin tức & Trải nghiệm — ${siteData.settings.brand_name || 'LECO-LINK'}`,
      siteData,
      articles,
      q: req.query.q || ''
    });
  },

  newsDetail: (req, res) => {
    const siteData = db.getPublicSiteData();
    const article = siteData.newsArticles.find((a) => a.id === req.params.id);
    if (!article) {
      return res.redirect('/tin-tuc');
    }
    const related = siteData.newsArticles.filter((a) => a.id !== article.id).slice(0, 3);
    res.render('pages/news_detail', {
      layout: 'layouts/main',
      activePage: 'news',
      title: `${article.title} — LECO-LINK`,
      siteData,
      article,
      related
    });
  },

  reviewsPage: (_req, res) => {
    const siteData = db.getPublicSiteData();
    res.render('pages/reviews', {
      layout: 'layouts/main',
      activePage: 'reviews',
      title: `Cảm nhận Du khách — ${siteData.settings.brand_name || 'LECO-LINK'}`,
      siteData
    });
  },

  submitReview: (req, res) => {
    try {
      const { name, city, stars, text } = req.body;
      if (!name || !text) {
        return res.status(400).json({ success: false, message: 'Vui lòng nhập tên và nội dung cảm nhận.' });
      }
      const starsInt = Math.min(5, Math.max(1, parseInt(stars, 10) || 5));
      db.run(
        `INSERT INTO reviews (id, name, city, stars, text, avatar, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, 0, 1)`,
        [uuidv4(), name.trim(), (city || 'Du khách TP.HCM').trim(), starsInt, text.trim(), 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80']
      );
      return res.json({ success: true, message: 'Cảm ơn bạn đã gửi đánh giá!' });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Lỗi gửi đánh giá: ' + err.message });
    }
  },

  publicData: (_req, res) => {
    res.json({
      success: true,
      data: db.getPublicSiteData()
    });
  },

  // ── City-Gate Visitor Login (Single Sign-On for all localities) ──
  visitorLoginPage: (req, res) => {
    const nextUrl = req.query.next || '';
    if (req.session?.visitor) {
      return res.redirect(nextUrl && nextUrl.startsWith('/') ? nextUrl : '/dia-phuong');
    }
    const siteData = db.getPublicSiteData();
    res.render('pages/visitor_login', {
      layout: 'layouts/main',
      activePage: 'login',
      title: 'Đăng nhập Du khách — LECO-LINK TP.HCM',
      siteData,
      nextUrl,
      googleConfigured: Boolean(config.google.clientId && config.google.clientSecret),
      error: req.query.error || ''
    });
  },

  googleAuthStart: (req, res) => {
    const nextUrl = req.query.next || '/dia-phuong';
    if (!config.google.clientId || !config.google.clientSecret) {
      return res.redirect(`/dang-nhap?error=${encodeURIComponent('Google OAuth chưa cấu hình GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET trên server. Bạn có thể dùng Đăng nhập Email hoặc Trải nghiệm nhanh bên dưới!')}&next=${encodeURIComponent(nextUrl)}`);
    }
    const state = crypto.randomBytes(16).toString('hex');
    req.session.oauthState = state;
    req.session.oauthNext = nextUrl.startsWith('/') && !nextUrl.startsWith('//') ? nextUrl : '/dia-phuong';
    const params = new URLSearchParams({
      client_id: config.google.clientId,
      redirect_uri: getOAuthCallbackUrl(req, 'google'),
      response_type: 'code',
      scope: 'openid profile email',
      state,
      prompt: 'select_account'
    });
    req.session.save(() => {
      res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
    });
  },

  googleAuthCallback: async (req, res) => {
    const nextUrl = (req.session && req.session.oauthNext) || '/dia-phuong';
    try {
      const { code, state, error } = req.query;
      if (error || !code) {
        return res.redirect(`/dang-nhap?error=${encodeURIComponent('Đăng nhập Google đã bị hủy hoặc từ chối.')}&next=${encodeURIComponent(nextUrl)}`);
      }
      if (!state || !req.session?.oauthState || state !== req.session.oauthState) {
        return res.redirect(`/dang-nhap?error=${encodeURIComponent('Phiên xác thực Google không hợp lệ, vui lòng thử lại.')}&next=${encodeURIComponent(nextUrl)}`);
      }
      delete req.session.oauthState;
      delete req.session.oauthNext;

      const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: String(code),
          client_id: config.google.clientId,
          client_secret: config.google.clientSecret,
          redirect_uri: getOAuthCallbackUrl(req, 'google'),
          grant_type: 'authorization_code'
        })
      });
      const tokenData = await tokenResp.json();
      if (!tokenData.access_token) {
        return res.redirect(`/dang-nhap?error=${encodeURIComponent('Không lấy được token từ Google.')}&next=${encodeURIComponent(nextUrl)}`);
      }

      const profileResp = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` }
      });
      const profile = await profileResp.json();
      const user = microsite.upsertGoogleVisitor({
        googleId: profile.sub,
        fullName: profile.name,
        email: profile.email,
        avatar: profile.picture
      });

      req.session.visitor = { id: user.id, full_name: user.full_name, email: user.email, avatar: user.avatar };
      req.session.save(() => {
        res.redirect(nextUrl);
      });
    } catch (err) {
      console.error('Google OAuth callback error:', err);
      res.redirect(`/dang-nhap?error=${encodeURIComponent('Lỗi kết nối Google OAuth: ' + err.message)}&next=${encodeURIComponent(nextUrl)}`);
    }
  },

  facebookAuthStart: (req, res) => {
    const nextUrl = req.query.next || '/dia-phuong';
    if (!config.facebook.appId || !config.facebook.appSecret) {
      return res.redirect(`/dang-nhap?error=${encodeURIComponent('Facebook OAuth chưa cấu hình FACEBOOK_APP_ID / FACEBOOK_APP_SECRET trên server. Vui lòng dùng Google hoặc Email!')}&next=${encodeURIComponent(nextUrl)}`);
    }
    const state = crypto.randomBytes(16).toString('hex');
    req.session.oauthState = state;
    req.session.oauthNext = nextUrl.startsWith('/') && !nextUrl.startsWith('//') ? nextUrl : '/dia-phuong';
    const params = new URLSearchParams({
      client_id: config.facebook.appId,
      redirect_uri: getOAuthCallbackUrl(req, 'facebook'),
      scope: 'public_profile,email',
      state
    });
    req.session.save(() => {
      res.redirect(`https://www.facebook.com/v19.0/dialog/oauth?${params.toString()}`);
    });
  },

  facebookAuthCallback: async (req, res) => {
    const nextUrl = (req.session && req.session.oauthNext) || '/dia-phuong';
    try {
      const { code, state, error } = req.query;
      if (error || !code) {
        return res.redirect(`/dang-nhap?error=${encodeURIComponent('Đăng nhập Facebook đã bị hủy.')}&next=${encodeURIComponent(nextUrl)}`);
      }
      if (!state || !req.session?.oauthState || state !== req.session.oauthState) {
        return res.redirect(`/dang-nhap?error=${encodeURIComponent('Phiên xác thực Facebook không hợp lệ.')}&next=${encodeURIComponent(nextUrl)}`);
      }
      delete req.session.oauthState;
      delete req.session.oauthNext;

      const tokenParams = new URLSearchParams({
        client_id: config.facebook.appId,
        client_secret: config.facebook.appSecret,
        redirect_uri: getOAuthCallbackUrl(req, 'facebook'),
        code: String(code)
      });
      const tokenResp = await fetch(`https://graph.facebook.com/v19.0/oauth/access_token?${tokenParams.toString()}`);
      const tokenData = await tokenResp.json();
      if (!tokenData.access_token) {
        return res.redirect(`/dang-nhap?error=${encodeURIComponent('Không lấy được token từ Facebook.')}&next=${encodeURIComponent(nextUrl)}`);
      }

      const profileResp = await fetch(`https://graph.facebook.com/me?fields=id,name,email,picture.type(large)&access_token=${encodeURIComponent(tokenData.access_token)}`);
      const profile = await profileResp.json();
      const user = microsite.upsertGoogleVisitor({
        googleId: `fb_${profile.id}`,
        fullName: profile.name,
        email: profile.email || `fb_${profile.id}@facebook.local`,
        avatar: profile.picture?.data?.url || ''
      });

      req.session.visitor = { id: user.id, full_name: user.full_name, email: user.email, avatar: user.avatar };
      req.session.save(() => {
        res.redirect(nextUrl);
      });
    } catch (err) {
      res.redirect(`/dang-nhap?error=${encodeURIComponent('Lỗi Facebook OAuth: ' + err.message)}&next=${encodeURIComponent(nextUrl)}`);
    }
  },

  handleVisitorLogin: (req, res) => {
    const nextUrl = req.body.next || '';
    const safeNext = nextUrl && nextUrl.startsWith('/') && !nextUrl.startsWith('//') ? nextUrl : '/dia-phuong';

    if (req.body.demo === '1') {
      const user = microsite.getOrCreateDemoVisitor();
      req.session.visitor = { id: user.id, full_name: user.full_name, email: user.email, avatar: user.avatar };
      return res.redirect(safeNext);
    }

    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';

    // Unified Login: check admin/locality_admin/merchant accounts first (like Bình Lợi's unifiedLoginForm)
    const teamUser = db.get('SELECT * FROM users WHERE lower(email) = ?', [email]);
    if (teamUser) {
      if (!bcrypt.compareSync(password, teamUser.password)) {
        return res.redirect(`/dang-nhap?error=${encodeURIComponent('Email hoặc mật khẩu không chính xác.')}&next=${encodeURIComponent(nextUrl)}`);
      }
      if (!teamUser.is_active) {
        return res.redirect(`/dang-nhap?error=${encodeURIComponent('Tài khoản này đã bị tạm khóa.')}&next=${encodeURIComponent(nextUrl)}`);
      }
      req.session.user = {
        id: teamUser.id, full_name: teamUser.full_name, email: teamUser.email,
        role: teamUser.role, locality_id: teamUser.locality_id || '',
        merchant_status: teamUser.merchant_status || 'none', shop_name: teamUser.shop_name || '', avatar: teamUser.avatar
      };
      req.session.visitor = { id: teamUser.id, full_name: teamUser.full_name, email: teamUser.email, avatar: teamUser.avatar || '' };
      if (teamUser.role === 'locality_admin' && teamUser.locality_id) return res.redirect(`/dia-phuong/${teamUser.locality_id}/admin`);
      if (teamUser.role === 'merchant' && teamUser.locality_id) return res.redirect(`/dia-phuong/${teamUser.locality_id}/merchant`);
      return res.redirect('/admin');
    }

    const { user, error } = microsite.registerOrLoginVisitor(req.body);
    if (error || !user) {
      return res.redirect(`/dang-nhap?error=${encodeURIComponent(error || 'Đăng nhập thất bại')}&next=${encodeURIComponent(nextUrl)}`);
    }
    req.session.visitor = { id: user.id, full_name: user.full_name, email: user.email, avatar: user.avatar };
    return res.redirect(safeNext);
  },

  visitorLogout: (req, res) => {
    if (req.session) delete req.session.visitor;
    return res.redirect('/');
  }
};

module.exports = HomeController;
