const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('../core/database');
const microsite = require('../core/microsite');
const cloudSync = require('../core/cloudSync');
const upload = require('../middleware/upload');

function slugify(str) {
  if (!str) return `item-${Date.now()}`;
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || `item-${Date.now()}`;
}

function formatDateBadges(dateStr) {
  const parts = (dateStr || '').split('-');
  if (parts.length === 3) {
    const day = parts[2].padStart(2, '0');
    const month = `TH${parseInt(parts[1], 10) || 1}`;
    return { day, month };
  }
  const now = new Date();
  return {
    day: String(now.getDate()).padStart(2, '0'),
    month: `TH${now.getMonth() + 1}`
  };
}

const AdminController = {
  dashboard: (req, res) => {
    const ocopCount = db.get('SELECT COUNT(*) as c FROM ocop_products WHERE is_active = 1')?.c || 0;
    const ocopTotal = db.get('SELECT COUNT(*) as c FROM ocop_products')?.c || 0;
    const locCount = db.get('SELECT COUNT(*) as c FROM localities WHERE is_active = 1')?.c || 0;
    const locTotal = db.get('SELECT COUNT(*) as c FROM localities')?.c || 0;
    const newsCount = db.get('SELECT COUNT(*) as c FROM news_articles WHERE is_active = 1')?.c || 0;
    const reviewCount = db.get('SELECT COUNT(*) as c FROM reviews WHERE is_active = 1')?.c || 0;
    const userCount = db.get('SELECT COUNT(*) as c FROM users')?.c || 0;
    const partnerCount = db.get('SELECT COUNT(*) as c FROM partners WHERE is_active = 1')?.c || 0;
    const unreadSupport = db.get("SELECT COUNT(*) as c FROM city_support_messages WHERE sender_role = 'visitor' AND is_read = 0")?.c || 0;
    const recentNews = db.all('SELECT id, title, published_date, day_badge, month_badge, image FROM news_articles ORDER BY published_date DESC LIMIT 4');
    const recentLocalities = db.all('SELECT id, name, area, category, image, lat, lng, external_url FROM localities ORDER BY sort_order ASC LIMIT 4');
    const localityOverview = microsite.getAllLocalityOverviewStats();
    const settings = db.getSettingsMap();

    res.render('admin/dashboard', {
      layout: 'layouts/admin',
      title: 'Tổng quan Admin',
      adminPage: 'dashboard',
      user: req.user,
      stats: { ocopCount, ocopTotal, locCount, locTotal, newsCount, reviewCount, userCount, partnerCount, unreadSupport },
      recentNews,
      recentLocalities,
      localityOverview,
      settings,
      cloudStatus: cloudSync.getStatus()
    });
  },

  settingsPage: (req, res) => {
    const settings = db.getSettingsMap();
    res.render('admin/settings', {
      layout: 'layouts/admin',
      title: 'Nền, Ảnh Hero & Nội dung Web',
      adminPage: 'settings',
      user: req.user,
      settings
    });
  },

  updateSettings: async (req, res) => {
    try {
      const entries = Object.entries(req.body || {});
      const upsert = db.db.prepare(`
        INSERT INTO settings (key_name, key_value)
        VALUES (?, ?)
        ON CONFLICT(key_name) DO UPDATE SET key_value = excluded.key_value
      `);
      for (const [k, v] of entries) {
        if (k.trim()) {
          upsert.run(k.trim(), v === null || v === undefined ? '' : String(v));
        }
      }
      db.notifyWrite();
      await cloudSync.flushNow();
      return res.json({ success: true, message: 'Đã lưu toàn bộ cấu hình giao diện & nội dung!' });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Lỗi lưu cấu hình: ' + err.message });
    }
  },

  // ==================== OCOP ====================
  ocopPage: (req, res) => {
    const products = db.all('SELECT * FROM ocop_products ORDER BY sort_order ASC, created_at DESC');
    res.render('admin/ocop', {
      layout: 'layouts/admin',
      title: 'Quản lý Sản phẩm OCOP',
      adminPage: 'ocop',
      user: req.user,
      products
    });
  },

  saveOcop: (req, res) => {
    try {
      const { id, name, origin, stars, badge, image, fallback_image, description, highlights, sort_order, is_active } = req.body;
      if (!name || !origin) {
        return res.status(400).json({ success: false, message: 'Vui lòng nhập tên sản phẩm và xuất xứ.' });
      }
      const starsInt = Math.min(5, Math.max(1, parseInt(stars, 10) || 5));
      const badgeText = (badge || '').trim() || `OCOP ${starsInt}★`;
      const highlightsList = Array.isArray(highlights)
        ? highlights
        : String(highlights || '').split(',').map((s) => s.trim()).filter(Boolean);
      const sortInt = parseInt(sort_order, 10) || 0;
      const activeInt = is_active === '0' || is_active === 0 || is_active === false ? 0 : 1;

      if (id && db.get('SELECT id FROM ocop_products WHERE id = ?', [id])) {
        db.run(
          `UPDATE ocop_products
           SET name = ?, origin = ?, stars = ?, badge = ?, image = ?, fallback_image = ?, description = ?, highlights_json = ?, sort_order = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [name.trim(), origin.trim(), starsInt, badgeText, image || '', fallback_image || image || '', description || '', JSON.stringify(highlightsList), sortInt, activeInt, id]
        );
        return res.json({ success: true, message: 'Đã cập nhật sản phẩm OCOP!' });
      }

      let newId = slugify(name);
      if (db.get('SELECT id FROM ocop_products WHERE id = ?', [newId])) {
        newId = `${newId}-${Date.now().toString().slice(-4)}`;
      }
      db.run(
        `INSERT INTO ocop_products (id, name, origin, stars, badge, image, fallback_image, description, highlights_json, sort_order, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [newId, name.trim(), origin.trim(), starsInt, badgeText, image || '/images/hero/hcmc-skyline.jpg', fallback_image || image || '/images/hero/hcmc-skyline.jpg', description || '', JSON.stringify(highlightsList), sortInt, activeInt]
      );
      return res.json({ success: true, message: 'Đã thêm sản phẩm OCOP mới!' });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Lỗi lưu OCOP: ' + err.message });
    }
  },

  toggleOcop: (req, res) => {
    const { id, is_active } = req.body;
    db.run('UPDATE ocop_products SET is_active = ? WHERE id = ?', [is_active ? 1 : 0, id]);
    res.json({ success: true, message: is_active ? 'Đã bật hiển thị' : 'Đã ẩn sản phẩm' });
  },

  deleteOcop: (req, res) => {
    db.run('DELETE FROM ocop_products WHERE id = ?', [req.body.id]);
    res.json({ success: true, message: 'Đã xóa sản phẩm OCOP' });
  },

  // ==================== LOCALITIES & MAP ====================
  localitiesPage: (req, res) => {
    const localities = microsite.getAllLocalityOverviewStats();
    res.render('admin/localities', {
      layout: 'layouts/admin',
      title: 'Quản lý Địa phương & Page con',
      adminPage: 'localities',
      user: req.user,
      localities
    });
  },

  saveLocality: (req, res) => {
    try {
      const { id, name, area, category, duration, highlight_label, image, fallback_image, description, spots, lat, lng, pin_title, pin_tag, pin_desc, external_url, sort_order, is_active, loc_admin_email, loc_admin_password } = req.body;
      if (!name || !area) {
        return res.status(400).json({ success: false, message: 'Vui lòng nhập tên địa phương và khu vực.' });
      }
      const spotsList = Array.isArray(spots)
        ? spots
        : String(spots || '').split(',').map((s) => s.trim()).filter(Boolean);
      const parsedLat = parseFloat(lat) || 10.7769;
      const parsedLng = parseFloat(lng) || 106.7009;
      const sortInt = parseInt(sort_order, 10) || 0;
      const activeInt = is_active === '0' || is_active === 0 || is_active === false ? 0 : 1;
      const extUrl = (external_url || '').trim();

      let targetLocId = id;
      let msg = '';

      if (id && db.get('SELECT id FROM localities WHERE id = ?', [id])) {
        db.run(
          `UPDATE localities
           SET name = ?, area = ?, category = ?, duration = ?, highlight_label = ?, image = ?, fallback_image = ?, description = ?, spots_json = ?, lat = ?, lng = ?, pin_title = ?, pin_tag = ?, pin_desc = ?, external_url = ?, sort_order = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [name.trim(), area.trim(), category || 'Du lịch', duration || '1 ngày', highlight_label || '', image || '', fallback_image || image || '', description || '', JSON.stringify(spotsList), parsedLat, parsedLng, pin_title || name.trim(), pin_tag || category || 'Điểm đến', pin_desc || description || '', extUrl, sortInt, activeInt, id]
        );
        msg = 'Đã cập nhật địa phương & ghim bản đồ!';
      } else {
        let newId = slugify(name);
        if (db.get('SELECT id FROM localities WHERE id = ?', [newId])) {
          newId = `${newId}-${Date.now().toString().slice(-4)}`;
        }
        targetLocId = newId;
        db.run(
          `INSERT INTO localities (id, name, area, category, duration, highlight_label, image, fallback_image, description, spots_json, lat, lng, pin_title, pin_tag, pin_desc, external_url, sort_order, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [newId, name.trim(), area.trim(), category || 'Du lịch', duration || '1 ngày', highlight_label || '', image || '/images/destinations/ben-nha-rong.jpg', fallback_image || image || '/images/hero/hcmc-skyline.jpg', description || '', JSON.stringify(spotsList), parsedLat, parsedLng, pin_title || name.trim(), pin_tag || category || 'Điểm đến', pin_desc || description || '', extUrl, sortInt, activeInt]
        );
        msg = 'Đã tạo Page Địa phương mới lên trang chủ & bản đồ!';
      }

      // Optionally create/update primary locality_admin account for this locality
      const cleanAdminEmail = (loc_admin_email || '').trim().toLowerCase();
      if (cleanAdminEmail && targetLocId) {
        const existingEmail = db.get('SELECT id FROM users WHERE lower(email) = ?', [cleanAdminEmail]);
        if (!existingEmail) {
          const hash = bcrypt.hashSync((loc_admin_password || '123456').trim(), 10);
          db.run(
            `INSERT INTO users (id, full_name, email, password, role, is_active, locality_id, merchant_status) VALUES (?, ?, ?, ?, 'locality_admin', 1, ?, 'none')`,
            [uuidv4(), `Admin ${name.trim()}`, cleanAdminEmail, hash, targetLocId]
          );
          msg += ` Đã cấp tài khoản Admin chính: ${cleanAdminEmail}`;
        }
      }
      return res.json({ success: true, message: msg });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Lỗi lưu địa phương: ' + err.message });
    }
  },

  toggleLocality: (req, res) => {
    const { id, is_active } = req.body;
    db.run('UPDATE localities SET is_active = ? WHERE id = ?', [is_active ? 1 : 0, id]);
    res.json({ success: true, message: is_active ? 'Đã bật hiển thị' : 'Đã ẩn địa phương' });
  },

  deleteLocality: (req, res) => {
    db.run('DELETE FROM localities WHERE id = ?', [req.body.id]);
    res.json({ success: true, message: 'Đã xóa địa phương' });
  },

  // ==================== NEWS ====================
  newsPage: (req, res) => {
    const articles = db.all('SELECT * FROM news_articles ORDER BY sort_order ASC, published_date DESC');
    const localities = db.all('SELECT id, name FROM localities ORDER BY sort_order ASC');
    res.render('admin/news', {
      layout: 'layouts/admin',
      title: 'Quản lý Tin tức',
      adminPage: 'news',
      user: req.user,
      articles,
      localities
    });
  },

  saveNews: (req, res) => {
    try {
      const { id, title, category, published_date, image, excerpt, content, locality_id, spot_slug, is_featured, sort_order, is_active } = req.body;
      if (!title) {
        return res.status(400).json({ success: false, message: 'Vui lòng nhập tiêu đề bài viết.' });
      }
      const dateVal = published_date || new Date().toISOString().slice(0, 10);
      const { day, month } = formatDateBadges(dateVal);
      const featuredInt = is_featured === '0' || is_featured === 0 || is_featured === false ? 0 : 1;
      const activeInt = is_active === '0' || is_active === 0 || is_active === false ? 0 : 1;
      const sortInt = parseInt(sort_order, 10) || 0;
      const locId = (locality_id || '').trim();
      const sSlug = (spot_slug || '').trim();

      if (id && db.get('SELECT id FROM news_articles WHERE id = ?', [id])) {
        db.run(
          `UPDATE news_articles
           SET title = ?, category = ?, published_date = ?, day_badge = ?, month_badge = ?, image = ?, excerpt = ?, content = ?, locality_id = ?, spot_slug = ?, is_featured = ?, sort_order = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [title.trim(), (category || 'TIN TỨC').trim(), dateVal, day, month, image || '/images/hero/hcmc-skyline.jpg', excerpt || '', content || excerpt || '', locId, sSlug, featuredInt, sortInt, activeInt, id]
        );
        return res.json({ success: true, message: 'Đã cập nhật bài viết tin tức!' });
      }

      let newId = slugify(title);
      if (db.get('SELECT id FROM news_articles WHERE id = ?', [newId])) {
        newId = `${newId}-${Date.now().toString().slice(-4)}`;
      }
      db.run(
        `INSERT INTO news_articles (id, title, category, published_date, day_badge, month_badge, image, excerpt, content, locality_id, spot_slug, is_featured, sort_order, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [newId, title.trim(), (category || 'TIN TỨC').trim(), dateVal, day, month, image || '/images/hero/hcmc-skyline.jpg', excerpt || '', content || excerpt || '', locId, sSlug, featuredInt, sortInt, activeInt]
      );
      return res.json({ success: true, message: 'Đã đăng bài viết tin tức mới!' });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Lỗi lưu bài viết: ' + err.message });
    }
  },

  toggleNews: (req, res) => {
    const { id, is_active } = req.body;
    db.run('UPDATE news_articles SET is_active = ? WHERE id = ?', [is_active ? 1 : 0, id]);
    res.json({ success: true, message: is_active ? 'Đã bật hiển thị' : 'Đã ẩn bài viết' });
  },

  deleteNews: (req, res) => {
    db.run('DELETE FROM news_articles WHERE id = ?', [req.body.id]);
    res.json({ success: true, message: 'Đã xóa bài viết tin tức' });
  },

  // ==================== REVIEWS ====================
  reviewsPage: (req, res) => {
    const reviews = db.all('SELECT * FROM reviews ORDER BY sort_order ASC, created_at DESC');
    res.render('admin/reviews', {
      layout: 'layouts/admin',
      title: 'Quản lý Đánh giá Du khách',
      adminPage: 'reviews',
      user: req.user,
      reviews
    });
  },

  saveReview: (req, res) => {
    try {
      const { id, name, city, stars, text, avatar, sort_order, is_active } = req.body;
      if (!name || !text) {
        return res.status(400).json({ success: false, message: 'Vui lòng nhập tên và nội dung cảm nhận.' });
      }
      const starsInt = Math.min(5, Math.max(1, parseInt(stars, 10) || 5));
      const sortInt = parseInt(sort_order, 10) || 0;
      const activeInt = is_active === '0' || is_active === 0 || is_active === false ? 0 : 1;

      if (id && db.get('SELECT id FROM reviews WHERE id = ?', [id])) {
        db.run(
          `UPDATE reviews SET name = ?, city = ?, stars = ?, text = ?, avatar = ?, sort_order = ?, is_active = ? WHERE id = ?`,
          [name.trim(), city || 'Du khách', starsInt, text.trim(), avatar || '', sortInt, activeInt, id]
        );
        return res.json({ success: true, message: 'Đã cập nhật đánh giá!' });
      }

      db.run(
        `INSERT INTO reviews (id, name, city, stars, text, avatar, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [uuidv4(), name.trim(), city || 'Du khách', starsInt, text.trim(), avatar || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80', sortInt, activeInt]
      );
      return res.json({ success: true, message: 'Đã thêm đánh giá mới!' });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Lỗi lưu đánh giá: ' + err.message });
    }
  },

  deleteReview: (req, res) => {
    db.run('DELETE FROM reviews WHERE id = ?', [req.body.id]);
    res.json({ success: true, message: 'Đã xóa đánh giá' });
  },

  // ==================== USERS (Thành phố, Admin Địa phương & Chủ Bán Hàng) ====================
  usersPage: (req, res) => {
    const users = db.all(`
      SELECT u.id, u.full_name, u.email, u.role, u.is_active, u.locality_id, u.merchant_status, u.shop_name, u.created_at,
             l.name as locality_name
      FROM users u
      LEFT JOIN localities l ON l.id = u.locality_id
      ORDER BY u.created_at DESC
    `);
    const localities = db.all('SELECT id, name FROM localities ORDER BY sort_order ASC');
    res.render('admin/users', {
      layout: 'layouts/admin',
      title: 'Quản lý Tài khoản (TP / Địa phương / Chủ Shop)',
      adminPage: 'users',
      user: req.user,
      users,
      localities
    });
  },

  createUser: (req, res) => {
    try {
      const { full_name, email, password, role, locality_id } = req.body;
      const cleanEmail = (email || '').trim().toLowerCase();
      if (!full_name || !cleanEmail || !password) {
        return res.status(400).json({ success: false, message: 'Vui lòng điền họ tên, email và mật khẩu.' });
      }
      if (db.get('SELECT id FROM users WHERE lower(email) = ?', [cleanEmail])) {
        return res.status(400).json({ success: false, message: 'Email này đã tồn tại trong hệ thống.' });
      }
      const allowedRoles = ['admin', 'editor', 'locality_admin', 'merchant'];
      const validRole = allowedRoles.includes(role) ? role : 'editor';
      const locId = (validRole === 'locality_admin' || validRole === 'merchant') ? (locality_id || '') : '';
      if ((validRole === 'locality_admin' || validRole === 'merchant') && !locId) {
        return res.status(400).json({ success: false, message: 'Vui lòng chọn Địa phương phụ trách cho tài khoản này.' });
      }
      const mStatus = validRole === 'merchant' ? 'unregistered' : 'none';
      const hashed = bcrypt.hashSync(password, 10);
      db.run(
        `INSERT INTO users (id, full_name, email, password, role, is_active, locality_id, merchant_status) VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
        [uuidv4(), full_name.trim(), cleanEmail, hashed, validRole, locId, mStatus]
      );
      return res.json({ success: true, message: 'Đã tạo tài khoản thành công!' });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Lỗi tạo tài khoản: ' + err.message });
    }
  },

  updateUser: (req, res) => {
    try {
      const { id, full_name, email, password, role, locality_id, is_active } = req.body;
      if (!id) return res.status(400).json({ success: false, message: 'Thiếu ID người dùng' });
      const activeInt = is_active === '0' || is_active === 0 || is_active === false ? 0 : 1;
      const allowedRoles = ['admin', 'editor', 'locality_admin', 'merchant'];
      const validRole = allowedRoles.includes(role) ? role : 'editor';
      const locId = (validRole === 'locality_admin' || validRole === 'merchant') ? (locality_id || '') : '';

      if (password && password.trim()) {
        const hashed = bcrypt.hashSync(password.trim(), 10);
        db.run(
          `UPDATE users SET full_name = ?, email = ?, password = ?, role = ?, locality_id = ?, is_active = ? WHERE id = ?`,
          [full_name.trim(), email.trim().toLowerCase(), hashed, validRole, locId, activeInt, id]
        );
      } else {
        db.run(
          `UPDATE users SET full_name = ?, email = ?, role = ?, locality_id = ?, is_active = ? WHERE id = ?`,
          [full_name.trim(), email.trim().toLowerCase(), validRole, locId, activeInt, id]
        );
      }
      return res.json({ success: true, message: 'Đã cập nhật tài khoản!' });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Lỗi cập nhật tài khoản: ' + err.message });
    }
  },

  deleteUser: (req, res) => {
    const { id } = req.body;
    if (id === req.user.id) {
      return res.status(400).json({ success: false, message: 'Không thể tự xóa tài khoản đang đăng nhập!' });
    }
    db.run('DELETE FROM users WHERE id = ?', [id]);
    res.json({ success: true, message: 'Đã xóa tài khoản' });
  },

  // ==================== PARTNERS / SPONSORS (Feedback 7a) ====================
  partnersPage: (req, res) => {
    const partners = db.all('SELECT * FROM partners ORDER BY sort_order ASC, created_at DESC');
    res.render('admin/partners', {
      layout: 'layouts/admin',
      title: 'Quản lý Đối tác & Nhà tài trợ',
      adminPage: 'partners',
      user: req.user,
      partners
    });
  },

  savePartner: (req, res) => {
    try {
      const { id, name, partner_type, logo, website, description, sort_order, is_active } = req.body;
      if (!name) {
        return res.status(400).json({ success: false, message: 'Vui lòng nhập tên đối tác / đơn vị.' });
      }
      const sortInt = parseInt(sort_order, 10) || 0;
      const activeInt = is_active === '0' || is_active === 0 || is_active === false ? 0 : 1;

      if (id && db.get('SELECT id FROM partners WHERE id = ?', [id])) {
        db.run(
          `UPDATE partners SET name = ?, partner_type = ?, logo = ?, website = ?, description = ?, sort_order = ?, is_active = ? WHERE id = ?`,
          [name.trim(), (partner_type || 'Đơn vị đồng hành').trim(), (logo || '').trim(), (website || '').trim(), (description || '').trim(), sortInt, activeInt, id]
        );
        return res.json({ success: true, message: 'Đã cập nhật thông tin đối tác!' });
      }

      db.run(
        `INSERT INTO partners (id, name, partner_type, logo, website, description, sort_order, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [uuidv4(), name.trim(), (partner_type || 'Đơn vị đồng hành').trim(), (logo || '').trim(), (website || '').trim(), (description || '').trim(), sortInt, activeInt]
      );
      return res.json({ success: true, message: 'Đã thêm đối tác / nhà tài trợ mới!' });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Lỗi lưu đối tác: ' + err.message });
    }
  },

  togglePartner: (req, res) => {
    const { id, is_active } = req.body;
    db.run('UPDATE partners SET is_active = ? WHERE id = ?', [is_active ? 1 : 0, id]);
    res.json({ success: true, message: is_active ? 'Đã bật hiển thị đối tác' : 'Đã ẩn đối tác' });
  },

  deletePartner: (req, res) => {
    db.run('DELETE FROM partners WHERE id = ?', [req.body.id]);
    res.json({ success: true, message: 'Đã xóa đối tác' });
  },

  // ==================== CITY SUPPORT INBOX (Feedback 6) ====================
  supportPage: (req, res) => {
    const threads = db.getAllCitySupportThreads();
    res.render('admin/support', {
      layout: 'layouts/admin',
      title: 'Hộp thư Hỗ trợ 24/7 TP.HCM',
      adminPage: 'support',
      user: req.user,
      threads
    });
  },

  replySupport: (req, res) => {
    const { session_key, message } = req.body;
    if (!session_key || !message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập nội dung phản hồi.' });
    }
    db.addCitySupportMessage({
      sessionKey: session_key,
      visitorName: req.user?.full_name || 'Hỗ trợ LECO-LINK 24/7',
      visitorContact: '',
      senderRole: 'admin',
      message: message.trim()
    });
    db.run(`UPDATE city_support_messages SET is_read = 1 WHERE session_key = ? AND sender_role = 'visitor'`, [session_key]);
    return res.json({ success: true, message: 'Đã gửi phản hồi cho du khách!' });
  },

  // ==================== SITEWIDE MEDIA & IMAGE HUB ====================
  mediaPage: async (req, res) => {
    const settings = db.getSettingsMap();
    const localities = db.all('SELECT id, name, area, category, image, external_url FROM localities ORDER BY sort_order ASC, created_at DESC');
    const ocopProducts = db.all('SELECT id, name, origin, stars, badge, image FROM ocop_products ORDER BY sort_order ASC, created_at DESC');
    const newsArticles = db.all('SELECT id, title, category, published_date, image FROM news_articles ORDER BY published_date DESC');
    const partners = db.all('SELECT id, name, partner_type, logo FROM partners ORDER BY sort_order ASC, created_at DESC');

    let uploadedFiles = [];
    const seenNames = new Set();
    try {
      const cloudFiles = await cloudSync.listCloudMediaFiles();
      for (const cf of cloudFiles) {
        seenNames.add(cf.name);
        uploadedFiles.push(cf);
      }
    } catch (_) {}

    try {
      const dir = upload.uploadDir;
      if (fs.existsSync(dir)) {
        fs.readdirSync(dir)
          .filter((name) => !name.startsWith('.') && !seenNames.has(name))
          .forEach((name) => {
            const fullPath = path.join(dir, name);
            const stat = fs.statSync(fullPath);
            const ext = path.extname(name).toLowerCase();
            const isVideo = ['.mp4', '.webm', '.mov', '.m4v', '.ogg'].includes(ext);
            uploadedFiles.push({
              name,
              url: `/uploads/media/${name}`,
              size: stat.size,
              mtime: stat.mtimeMs,
              isVideo,
              source: 'local'
            });
          });
      }
      uploadedFiles.sort((a, b) => (b.mtime || 0) - (a.mtime || 0));
    } catch (_) {}

    res.render('admin/media', {
      layout: 'layouts/admin',
      title: 'Trung Tâm Ảnh & Video Toàn Web',
      adminPage: 'media',
      user: req.user,
      settings,
      localities,
      ocopProducts,
      newsArticles,
      partners,
      uploadedFiles,
      cloudStatus: cloudSync.getStatus()
    });
  },

  assignMedia: async (req, res) => {
    try {
      const targetType = String(req.body.target_type || '').trim();
      const targetKey = String(req.body.target_key || '').trim();
      let url = String(req.body.url || '').trim();
      if (req.file) {
        url = await upload.persistUploadedFile(req.file);
      }

      if (!targetType || !targetKey) {
        return res.status(400).json({ success: false, message: 'Thiếu thông tin vị trí hiển thị cần cập nhật.' });
      }

      if (targetType === 'setting') {
        const allowedKeys = new Set([
          'hero_bg_image', 'hero_video_url', 'hero_video_poster',
          'bento_dest_image', 'bento_video_url', 'bento_video_poster', 'bento_ocop_image',
          'eco_showcase_image', 'city_photo_image', 'reviews_cover_image', 'brand_logo', 'page_bg_image',
          'mosaic_1_image', 'mosaic_2_image', 'mosaic_3_image', 'mosaic_4_image'
        ]);
        if (!allowedKeys.has(targetKey)) {
          return res.status(400).json({ success: false, message: 'Khóa cấu hình không hợp lệ.' });
        }
        db.run(
          `INSERT INTO settings (key_name, key_value) VALUES (?, ?)
           ON CONFLICT(key_name) DO UPDATE SET key_value = excluded.key_value`,
          [targetKey, url]
        );
        await cloudSync.flushNow();
        return res.json({ success: true, url, message: url ? 'Đã cập nhật & lưu lên web ngay lập tức!' : 'Đã xóa media khỏi vị trí này!' });
      }

      if (targetType === 'locality') {
        db.run('UPDATE localities SET image = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [url, targetKey]);
        await cloudSync.flushNow();
        return res.json({ success: true, url, message: 'Đã cập nhật ảnh Địa phương lên web!' });
      }

      if (targetType === 'ocop') {
        db.run('UPDATE ocop_products SET image = ?, fallback_image = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [url, url, targetKey]);
        await cloudSync.flushNow();
        return res.json({ success: true, url, message: 'Đã cập nhật ảnh Sản phẩm OCOP lên web!' });
      }

      if (targetType === 'news') {
        db.run('UPDATE news_articles SET image = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [url, targetKey]);
        await cloudSync.flushNow();
        return res.json({ success: true, url, message: 'Đã cập nhật ảnh Bài viết Tin tức!' });
      }

      if (targetType === 'partner') {
        db.run('UPDATE partners SET logo = ? WHERE id = ?', [url, targetKey]);
        await cloudSync.flushNow();
        return res.json({ success: true, url, message: 'Đã cập nhật Logo Đối tác!' });
      }

      return res.status(400).json({ success: false, message: 'Loại đích cập nhật không hợp lệ.' });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Lỗi cập nhật media: ' + err.message });
    }
  },

  deleteMediaFile: async (req, res) => {
    try {
      const filename = path.basename(String(req.body.filename || '').trim());
      if (!filename || filename.includes('..')) {
        return res.status(400).json({ success: false, message: 'Tên tệp không hợp lệ.' });
      }
      const targetPath = path.join(upload.uploadDir, filename);
      if (fs.existsSync(targetPath)) {
        fs.unlinkSync(targetPath);
      }
      try {
        await cloudSync.deleteCloudMediaFile(filename);
      } catch (_) {}
      return res.json({ success: true, message: 'Đã xóa tệp khỏi thư viện.' });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Lỗi xóa tệp: ' + err.message });
    }
  },

  // ==================== MEDIA UPLOAD ====================
  uploadImage: async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'Chưa chọn tệp hình ảnh để tải lên.' });
      }
      const publicUrl = await upload.persistUploadedFile(req.file);
      return res.json({
        success: true,
        message: 'Tải ảnh lên thành công!',
        url: publicUrl
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message || 'Lỗi tải ảnh lên.' });
    }
  },

  uploadVideo: async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'Chưa chọn tệp video để tải lên.' });
      }
      const publicUrl = await upload.persistUploadedFile(req.file);
      return res.json({
        success: true,
        message: 'Tải video lên thành công!',
        url: publicUrl
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message || 'Lỗi tải video lên.' });
    }
  },

  // ==================== DATABASE BACKUP / RESTORE ====================
  exportBackup: (_req, res) => {
    try {
      const snapshot = cloudSync.dumpSnapshot();
      const stamp = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Disposition', `attachment; filename="leco-link-backup-${stamp}.json"`);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return res.send(JSON.stringify(snapshot, null, 2));
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Lỗi xuất sao lưu: ' + err.message });
    }
  },

  importBackup: async (req, res) => {
    try {
      const snapshot = req.body && req.body.snapshot ? req.body.snapshot : req.body;
      if (!snapshot || !snapshot.tables || typeof snapshot.tables !== 'object') {
        return res.status(400).json({ success: false, message: 'File sao lưu JSON không đúng định dạng.' });
      }
      const restored = cloudSync.restoreSnapshot(snapshot);
      db.notifyWrite();
      await cloudSync.flushNow();
      return res.json({ success: true, message: `Đã khôi phục ${restored} bản ghi từ file sao lưu!` });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Lỗi khôi phục sao lưu: ' + err.message });
    }
  }
};

module.exports = AdminController;
