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
  const proto = req.headers['x-forwarded-proto'] ? String(req.headers['x-forwarded-proto']).split(',')[0].trim() : 'https';
  const base = config.baseUrl ? config.baseUrl.replace(/\/$/, '') : `${proto}://${host}`;
  return `${base}/auth/${provider}/callback`;
}

const HomeController = {
  index: (_req, res) => {
    const siteData = db.getPublicSiteData();
    res.render('home/index', {
      layout: 'layouts/main',
      activePage: 'home',
      title: `${siteData.settings.brand_name || 'LECO-LINK'} - ${siteData.settings.hero_title_highlight || 'LOCAL ECOSYSTEM LINK'}`,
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
      title: `Sản phẩm OCOP - ${siteData.settings.brand_name || 'LECO-LINK'}`,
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
      title: `${product.name} - OCOP TP.HCM`,
      metaDescription: product.description || `${product.name} - Đặc sản OCOP ${product.stars} sao từ ${product.origin} trên hệ sinh thái LECO-LINK TP.HCM.`,
      ogImage: product.image || '/images/hero/hcmc-skyline.jpg',
      siteData,
      product,
      related
    });
  },

  localitiesList: (req, res) => {
    const siteData = db.getPublicSiteData();
    const q = (req.query.q || '').trim().toLowerCase();
    const catFilter = req.query.category || 'all';
    const durFilter = (req.query.duration || '').trim().toLowerCase();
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
    if (durFilter) {
      localities = localities.filter((l) => {
        const d = (l.duration || '').toLowerCase();
        if (durFilter === 'half') return d.includes('nửa') || d.includes('giờ') || d.includes('3');
        if (durFilter === 'full') return d.includes('1 ngày') || d.includes('1 -');
        if (durFilter === 'weekend') return d.includes('2') || d.includes('cuối tuần') || d.includes('1 ngày');
        return true;
      });
    }

    res.render('pages/localities', {
      layout: 'layouts/main',
      activePage: 'localities',
      title: `Địa phương Du lịch - ${siteData.settings.brand_name || 'LECO-LINK'}`,
      siteData,
      localities,
      categories,
      q: req.query.q || '',
      catFilter,
      durFilter: req.query.duration || ''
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
      title: `Bản đồ TP.HCM - ${siteData.settings.brand_name || 'LECO-LINK'}`,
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
      title: `Tin tức & Trải nghiệm - ${siteData.settings.brand_name || 'LECO-LINK'}`,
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

    // Resolve direct locality / spot target for Feedback 5
    const linkedLocality = article.locality_id
      ? siteData.localities.find((l) => l.id === article.locality_id)
      : siteData.localities.find((l) => {
          const hay = `${article.title} ${article.excerpt} ${article.content}`.toLowerCase();
          const shortName = l.name.split(/\s[\u2014-]\s|\u2014/)[0].trim().toLowerCase();
          return hay.includes(shortName) || hay.includes((l.area || '').toLowerCase());
        });

    const linkedSpot = linkedLocality && article.spot_slug
      ? microsite.getSpotBySlug(linkedLocality.id, article.spot_slug)
      : null;

    let directHref = '/dia-phuong';
    let directLabel = 'Khám phá địa phương';
    let directExternal = false;
    if (linkedLocality) {
      if (linkedLocality.external_url && /^https?:\/\//i.test(linkedLocality.external_url)) {
        directHref = linkedLocality.external_url;
        directLabel = `Khám phá ${linkedLocality.name.split(/\s[\u2014-]\s|\u2014/)[0].trim()}`;
        directExternal = true;
      } else if (linkedSpot) {
        directHref = `/dia-phuong/${linkedLocality.id}/kham-pha/${linkedSpot.slug}`;
        directLabel = `Khám phá ${linkedSpot.name}`;
      } else {
        directHref = `/dia-phuong/${linkedLocality.id}/`;
        directLabel = `Khám phá ${linkedLocality.name.split(/\s[\u2014-]\s|\u2014/)[0].trim()}`;
      }
    }

    const { shops: recShops, spots: recSpots } = microsite.getLocalityRecommendedShopsAndSpots(linkedLocality ? linkedLocality.id : '');
    const recOcop = linkedLocality
      ? siteData.ocopProducts
          .filter((p) => (p.origin || '').toLowerCase().includes((linkedLocality.area || '').toLowerCase().replace('huyện ', '').replace('tp. ', '')) || (p.origin || '').toLowerCase().includes(linkedLocality.name.split(/\s[\u2014-]\s|\u2014/)[0].trim().toLowerCase()))
          .concat(siteData.ocopProducts)
          .filter((v, idx, arr) => arr.findIndex((x) => x.id === v.id) === idx)
          .slice(0, 3)
      : siteData.ocopProducts.slice(0, 3);

    res.render('pages/news_detail', {
      layout: 'layouts/main',
      activePage: 'news',
      title: `${article.title} - LECO-LINK`,
      metaDescription: article.excerpt || `${article.title} - Tin tức & Cẩm nang du lịch TP.HCM trên hệ sinh thái LECO-LINK.`,
      ogImage: article.image || '/images/hero/hcmc-skyline.jpg',
      siteData,
      article,
      related,
      linkedLocality: linkedLocality || null,
      linkedSpot: linkedSpot || null,
      directHref,
      directLabel,
      directExternal,
      recShops: recShops || [],
      recSpots: recSpots || [],
      recOcop: recOcop || []
    });
  },

  aboutPage: (_req, res) => {
    const siteData = db.getPublicSiteData();
    res.render('pages/about', {
      layout: 'layouts/main',
      activePage: 'about',
      title: `Về Chúng Tôi & Liên Hệ - ${siteData.settings.brand_name || 'LECO-LINK'}`,
      siteData
    });
  },

  citySupportGet: (req, res) => {
    const sessionKey = req.session?.visitor?.id || req.session?.user?.id || req.sessionID;
    const messages = db.getCitySupportMessages(sessionKey);
    return res.json({ success: true, messages });
  },

  citySupportSend: (req, res) => {
    try {
      const sessionKey = req.session?.visitor?.id || req.session?.user?.id || req.sessionID;
      const msgText = (req.body.message || '').trim();
      if (!msgText) {
        return res.status(400).json({ success: false, message: 'Vui lòng nhập nội dung cần hỗ trợ.' });
      }
      const existing = db.getCitySupportMessages(sessionKey);
      const visitorName = (req.body.name || req.session?.visitor?.full_name || req.session?.user?.full_name || 'Du khách').trim();
      const visitorContact = (req.body.contact || req.session?.visitor?.phone || req.session?.visitor?.email || '').trim();

      const saved = db.addCitySupportMessage({
        sessionKey,
        visitorName,
        visitorContact,
        senderRole: 'visitor',
        message: msgText
      });

      let autoReply = null;
      if (existing.length === 0) {
        const s = db.getSettingsMap();
        autoReply = db.addCitySupportMessage({
          sessionKey,
          visitorName: 'Hỗ trợ LECO-LINK 24/7',
          visitorContact: '',
          senderRole: 'admin',
          message: `Xin chào ${visitorName}! Đội ngũ LECO-LINK 24/7 đã tiếp nhận yêu cầu của bạn và sẽ phản hồi ngay. Trường hợp khẩn cấp, bạn có thể gọi Hotline ${s.contact_hotline || '1900 6868'} nhé!`
        });
      }
      return res.json({ success: true, message: saved, autoReply });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Lỗi gửi tin nhắn: ' + err.message });
    }
  },

  reviewsPage: (_req, res) => {
    const siteData = db.getPublicSiteData();
    res.render('pages/reviews', {
      layout: 'layouts/main',
      activePage: 'reviews',
      title: `Cảm nhận Du khách - ${siteData.settings.brand_name || 'LECO-LINK'}`,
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

  robotsTxt: (req, res) => {
    const origin = res.locals.siteOrigin || 'https://hist-websitetphcm.onrender.com';
    res.type('text/plain').send(
`User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/

Sitemap: ${origin}/sitemap.xml
`
    );
  },

  sitemapXml: (req, res) => {
    const origin = res.locals.siteOrigin || 'https://hist-websitetphcm.onrender.com';
    const siteData = db.getPublicSiteData();
    const today = new Date().toISOString().slice(0, 10);
    const urls = [
      { loc: `${origin}/`, priority: '1.0', changefreq: 'daily' },
      { loc: `${origin}/ocop`, priority: '0.9', changefreq: 'weekly' },
      { loc: `${origin}/dia-phuong`, priority: '0.9', changefreq: 'weekly' },
      { loc: `${origin}/ban-do`, priority: '0.8', changefreq: 'weekly' },
      { loc: `${origin}/tin-tuc`, priority: '0.9', changefreq: 'daily' },
      { loc: `${origin}/danh-gia`, priority: '0.7', changefreq: 'weekly' },
      { loc: `${origin}/gioi-thieu`, priority: '0.7', changefreq: 'monthly' }
    ];
    for (const p of siteData.ocopProducts || []) {
      urls.push({ loc: `${origin}/ocop/${encodeURIComponent(p.id)}`, priority: '0.8', changefreq: 'weekly' });
    }
    for (const l of siteData.localities || []) {
      if (!l.external_url) {
        urls.push({ loc: `${origin}/dia-phuong/${encodeURIComponent(l.id)}/`, priority: '0.85', changefreq: 'weekly' });
        urls.push({ loc: `${origin}/dia-phuong/${encodeURIComponent(l.id)}/kham-pha`, priority: '0.8', changefreq: 'weekly' });
        urls.push({ loc: `${origin}/dia-phuong/${encodeURIComponent(l.id)}/shop`, priority: '0.8', changefreq: 'weekly' });
      }
    }
    for (const n of siteData.newsArticles || []) {
      urls.push({ loc: `${origin}/tin-tuc/${encodeURIComponent(n.id)}`, priority: '0.8', changefreq: 'weekly' });
    }
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      urls.map((u) => `  <url><loc>${u.loc}</loc><lastmod>${today}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`).join('\n') +
      `\n</urlset>`;
    res.type('application/xml').send(xml);
  },

  publicData: (_req, res) => {
    res.json({
      success: true,
      data: db.getPublicSiteData()
    });
  },

  // ── City-Gate Visitor Login & Registration (Tourist + Merchant, Email or Phone) ──
  visitorLoginPage: (req, res) => {
    const nextUrl = req.query.next || '';
    const tab = req.query.tab === 'register' ? 'register' : 'login';
    if (req.session?.visitor && tab !== 'register') {
      return res.redirect(nextUrl && nextUrl.startsWith('/') ? nextUrl : '/dia-phuong');
    }
    const siteData = db.getPublicSiteData();
    const internalLocalities = siteData.localities.filter((l) => !l.external_url);
    res.render('pages/visitor_login', {
      layout: 'layouts/main',
      activePage: 'login',
      title: tab === 'register' ? 'Đăng ký tài khoản - LECO-LINK TP.HCM' : 'Đăng nhập - LECO-LINK TP.HCM',
      siteData,
      internalLocalities,
      nextUrl,
      tab,
      googleConfigured: Boolean(config.google.clientId && config.google.clientSecret),
      facebookConfigured: Boolean(config.facebook.appId && config.facebook.appSecret),
      error: req.query.error || '',
      success: req.query.success || ''
    });
  },

  handleVisitorRegister: (req, res) => {
    const nextUrl = req.body.next || '';
    const safeNext = nextUrl && nextUrl.startsWith('/') && !nextUrl.startsWith('//') ? nextUrl : '/dia-phuong';
    const accountType = req.body.account_type === 'merchant' ? 'merchant' : 'tourist';
    const fullName = (req.body.full_name || '').trim();
    const identifier = (req.body.identifier || req.body.email || '').trim();
    const password = (req.body.password || '').trim();
    const confirmPassword = (req.body.confirm_password || '').trim();
    const localityId = (req.body.locality_id || '').trim();

    if (!fullName || !identifier || !password) {
      return res.redirect(`/dang-nhap?tab=register&error=${encodeURIComponent('Vui lòng nhập đầy đủ Họ tên, Email/Số điện thoại và Mật khẩu.')}&next=${encodeURIComponent(nextUrl)}`);
    }
    if (password.length < 4) {
      return res.redirect(`/dang-nhap?tab=register&error=${encodeURIComponent('Mật khẩu cần tối thiểu 4 ký tự.')}&next=${encodeURIComponent(nextUrl)}`);
    }
    if (confirmPassword && confirmPassword !== password) {
      return res.redirect(`/dang-nhap?tab=register&error=${encodeURIComponent('Mật khẩu xác nhận không khớp.')}&next=${encodeURIComponent(nextUrl)}`);
    }

    const isPhone = microsite.isPhoneIdentifier(identifier);
    const cleanPhone = isPhone ? microsite.normalizePhone(identifier) : '';
    const cleanEmail = isPhone ? `${cleanPhone}@phone.lecolink.vn` : identifier.toLowerCase();

    if (!isPhone && !cleanEmail.includes('@')) {
      return res.redirect(`/dang-nhap?tab=register&error=${encodeURIComponent('Vui lòng nhập đúng định dạng Email hoặc Số điện thoại (VD: 0901234567).')}&next=${encodeURIComponent(nextUrl)}`);
    }

    if (accountType === 'merchant') {
      const targetLoc = localityId || 'quan-1';
      const locRow = db.get('SELECT id, name FROM localities WHERE id = ?', [targetLoc]);
      if (!locRow) {
        return res.redirect(`/dang-nhap?tab=register&error=${encodeURIComponent('Vui lòng chọn địa phương dự kiến đăng bán.')}&next=${encodeURIComponent(nextUrl)}`);
      }
      const dupUser = db.get(
        `SELECT id FROM users WHERE lower(email) = ? OR (phone != '' AND phone = ?)`,
        [cleanEmail, cleanPhone]
      );
      if (dupUser) {
        return res.redirect(`/dang-nhap?tab=register&error=${encodeURIComponent('Email hoặc Số điện thoại này đã tồn tại tài khoản bán hàng. Vui lòng đăng nhập!')}&next=${encodeURIComponent(nextUrl)}`);
      }
      const newId = uuidv4();
      const hashed = bcrypt.hashSync(password, 10);
      db.run(
        `INSERT INTO users (id, full_name, email, phone, password, role, is_active, locality_id, merchant_status)
         VALUES (?, ?, ?, ?, ?, 'merchant', 1, ?, 'unregistered')`,
        [newId, fullName, cleanEmail, cleanPhone, hashed, locRow.id]
      );

      req.session.user = {
        id: newId,
        full_name: fullName,
        email: cleanEmail,
        phone: cleanPhone,
        role: 'merchant',
        locality_id: locRow.id,
        merchant_status: 'unregistered',
        shop_name: '',
        avatar: ''
      };
      req.session.visitor = { id: newId, full_name: fullName, email: cleanEmail, phone: cleanPhone, avatar: '' };
      return req.session.save(() => {
        res.redirect(`/dia-phuong/${locRow.id}/merchant?welcome=1`);
      });
    }

    // Tourist account registration (stored directly in locality_visitors, no email/SMS OTP)
    const { user, error } = microsite.registerVisitorAccount({
      full_name: fullName,
      identifier,
      password
    });
    if (error || !user) {
      return res.redirect(`/dang-nhap?tab=register&error=${encodeURIComponent(error || 'Đăng ký thất bại.')}&next=${encodeURIComponent(nextUrl)}`);
    }
    req.session.visitor = { id: user.id, full_name: user.full_name, email: user.email, phone: user.phone || '', avatar: user.avatar };
    return req.session.save(() => {
      res.redirect(safeNext);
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
      req.session.visitor = { id: user.id, full_name: user.full_name, email: user.email, phone: user.phone || '', avatar: user.avatar };
      return res.redirect(safeNext);
    }

    const rawIdentifier = (req.body.identifier || req.body.email || '').trim();
    const cleanEmail = rawIdentifier.toLowerCase();
    const cleanPhone = microsite.normalizePhone(rawIdentifier);
    const password = req.body.password || '';

    // 1. Check team / admin / locality_admin / merchant accounts by Email OR Phone
    const teamUser = db.get(
      `SELECT * FROM users WHERE lower(email) = ? OR (phone != '' AND phone = ?)`,
      [cleanEmail, cleanPhone]
    );
    if (teamUser) {
      if (!bcrypt.compareSync(password, teamUser.password)) {
        return res.redirect(`/dang-nhap?error=${encodeURIComponent('Email/SĐT hoặc mật khẩu không chính xác.')}&next=${encodeURIComponent(nextUrl)}`);
      }
      if (!teamUser.is_active) {
        return res.redirect(`/dang-nhap?error=${encodeURIComponent('Tài khoản này đã bị tạm khóa.')}&next=${encodeURIComponent(nextUrl)}`);
      }
      req.session.user = {
        id: teamUser.id, full_name: teamUser.full_name, email: teamUser.email, phone: teamUser.phone || '',
        role: teamUser.role, locality_id: teamUser.locality_id || '',
        merchant_status: teamUser.merchant_status || 'none', shop_name: teamUser.shop_name || '', avatar: teamUser.avatar
      };
      req.session.visitor = { id: teamUser.id, full_name: teamUser.full_name, email: teamUser.email, phone: teamUser.phone || '', avatar: teamUser.avatar || '' };
      return req.session.save(() => {
        if (teamUser.role === 'locality_admin' && teamUser.locality_id) return res.redirect(`/dia-phuong/${teamUser.locality_id}/admin`);
        if (teamUser.role === 'merchant' && teamUser.locality_id) return res.redirect(`/dia-phuong/${teamUser.locality_id}/merchant`);
        return res.redirect('/admin');
      });
    }

    // 2. Check Tourist accounts by Email OR Phone
    const { user, error } = microsite.loginVisitorByIdentifier(rawIdentifier, password);
    if (error || !user) {
      return res.redirect(`/dang-nhap?error=${encodeURIComponent(error || 'Đăng nhập thất bại.')}&next=${encodeURIComponent(nextUrl)}`);
    }
    req.session.visitor = { id: user.id, full_name: user.full_name, email: user.email, phone: user.phone || '', avatar: user.avatar };
    return req.session.save(() => {
      res.redirect(safeNext);
    });
  },

  visitorLogout: (req, res) => {
    if (req.session) {
      return req.session.destroy(() => {
        res.clearCookie('lecolink_sid');
        res.redirect('/');
      });
    }
    res.clearCookie('lecolink_sid');
    return res.redirect('/');
  }
};

module.exports = HomeController;
