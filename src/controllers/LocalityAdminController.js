/**
 * Locality Admin & Merchant Portal Controller
 * Mirrors Bình Lợi Admin Panel per-locality (/dia-phuong/:slug/admin/...)
 * + Merchant Registration, Approval & Product Publishing (/dia-phuong/:slug/merchant)
 */
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('../core/database');
const microsite = require('../core/microsite');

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

function getLocalityOr404(req, res) {
  const locality = microsite.getLocalityBySlug(req.params.slug);
  if (!locality) {
    res.redirect('/admin');
    return null;
  }
  return locality;
}

const LocalityAdminController = {
  // ── 1. Dashboard (Bình Lợi Admin Style) ─────────────────────────
  dashboard: (req, res) => {
    const locality = getLocalityOr404(req, res);
    if (!locality) return;
    const base = `/dia-phuong/${locality.id}`;
    const stats = microsite.getAdminLocalityStats(locality.id);
    const pendingMerchants = microsite.getLocalityMerchants(locality.id).filter(m => m.merchant_status === 'pending');
    const recentBookings = microsite.getLocalityAllBookings(locality.id).slice(0, 5);

    res.render('microsite/admin/dashboard', {
      layout: 'microsite/admin/layout',
      title: `Dashboard — ${locality.name}`,
      adminPage: 'dashboard',
      locality, base, user: req.user, stats, pendingMerchants, recentBookings
    });
  },

  // ── 2. Destinations / Spots ─────────────────────────────────────
  destinationsPage: (req, res) => {
    const locality = getLocalityOr404(req, res);
    if (!locality) return;
    const base = `/dia-phuong/${locality.id}`;
    const spots = db.all('SELECT * FROM locality_spots WHERE locality_id = ? ORDER BY sort_order ASC, created_at DESC', [locality.id]);
    res.render('microsite/admin/destinations', {
      layout: 'microsite/admin/layout',
      title: `Quản lý Địa điểm — ${locality.name}`,
      adminPage: 'destinations',
      locality, base, user: req.user, spots
    });
  },

  saveDestination: (req, res) => {
    try {
      const locality = microsite.getLocalityBySlug(req.params.slug);
      if (!locality) return res.status(404).json({ success: false, message: 'Không tìm thấy địa phương.' });
      const { id, name, type, cover_image, description, highlight, story, open_hours, cost, best_time, checkin_tip, points, lat, lng, sort_order, is_active } = req.body;
      if (!name) return res.status(400).json({ success: false, message: 'Vui lòng nhập tên địa điểm.' });

      const activeInt = is_active === '0' || is_active === 0 ? 0 : 1;
      const ptsInt = parseInt(points, 10) || 50;
      const sortInt = parseInt(sort_order, 10) || 0;
      const latNum = parseFloat(lat) || locality.lat || 10.7769;
      const lngNum = parseFloat(lng) || locality.lng || 106.7009;

      if (id && db.get('SELECT id FROM locality_spots WHERE id = ? AND locality_id = ?', [id, locality.id])) {
        db.run(
          `UPDATE locality_spots SET name=?, type=?, cover_image=?, description=?, short_desc=?, highlight=?, story=?, open_hours=?, cost=?, best_time=?, checkin_tip=?, points=?, lat=?, lng=?, sort_order=?, is_active=?, updated_at=CURRENT_TIMESTAMP WHERE id=? AND locality_id=?`,
          [name.trim(), type || 'culture', cover_image || locality.image, description || '', description || '', highlight || '', story || '', open_hours || 'Cả ngày', cost || 'Miễn phí', best_time || 'Sáng sớm', checkin_tip || '', ptsInt, latNum, lngNum, sortInt, activeInt, id, locality.id]
        );
        return res.json({ success: true, message: 'Đã cập nhật địa điểm!' });
      }

      let slug = slugify(name);
      if (db.get('SELECT id FROM locality_spots WHERE locality_id = ? AND slug = ?', [locality.id, slug])) {
        slug = `${slug}-${Date.now().toString().slice(-4)}`;
      }
      db.run(
        `INSERT INTO locality_spots (id, locality_id, name, slug, type, cover_image, description, short_desc, highlight, story, open_hours, cost, best_time, checkin_tip, points, lat, lng, sort_order, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [uuidv4(), locality.id, name.trim(), slug, type || 'culture', cover_image || locality.image || '/images/hero/hcmc-skyline.jpg', description || '', description || '', highlight || '', story || '', open_hours || 'Cả ngày', cost || 'Miễn phí', best_time || 'Sáng sớm', checkin_tip || '', ptsInt, latNum, lngNum, sortInt, activeInt]
      );
      return res.json({ success: true, message: 'Đã thêm địa điểm mới!' });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  },

  deleteDestination: (req, res) => {
    db.run('DELETE FROM locality_spots WHERE id = ? AND locality_id = ?', [req.body.id, req.params.slug]);
    res.json({ success: true, message: 'Đã xóa địa điểm!' });
  },

  // ── 3. Shops & Bookings ─────────────────────────────────────────
  shopsPage: (req, res) => {
    const locality = getLocalityOr404(req, res);
    if (!locality) return;
    const base = `/dia-phuong/${locality.id}`;
    const shops = microsite.getAdminLocalityShops(locality.id);
    const bookings = microsite.getLocalityAllBookings(locality.id);
    const spots = microsite.getLocalitySpots(locality.id);
    res.render('microsite/admin/shops', {
      layout: 'microsite/admin/layout',
      title: `Quản lý Shop & Sản phẩm — ${locality.name}`,
      adminPage: 'shops',
      locality, base, user: req.user, shops, bookings, spots
    });
  },

  saveShop: (req, res) => {
    try {
      const locality = microsite.getLocalityBySlug(req.params.slug);
      if (!locality) return res.status(404).json({ success: false, message: 'Không tìm thấy địa phương.' });
      const { id, title, description, price, duration, destination_name, image, sort_order, is_active } = req.body;
      if (!title) return res.status(400).json({ success: false, message: 'Vui lòng nhập tên sản phẩm / workshop.' });

      const priceInt = parseInt(price, 10) || 0;
      const sortInt = parseInt(sort_order, 10) || 0;
      const activeInt = is_active === '0' || is_active === 0 ? 0 : 1;

      if (id && db.get('SELECT id FROM locality_shops WHERE id = ? AND locality_id = ?', [id, locality.id])) {
        db.run(
          `UPDATE locality_shops SET title=?, description=?, price=?, duration=?, destination_name=?, image=?, sort_order=?, is_active=?, approval_status='approved' WHERE id=? AND locality_id=?`,
          [title.trim(), description || '', priceInt, duration || 'Quy cách chuẩn', destination_name || locality.name, image || locality.image, sortInt, activeInt, id, locality.id]
        );
        return res.json({ success: true, message: 'Đã cập nhật sản phẩm Shop!' });
      }

      db.run(
        `INSERT INTO locality_shops (id, locality_id, destination_name, title, description, price, duration, image, sort_order, is_active, approval_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved')`,
        [uuidv4(), locality.id, destination_name || locality.name, title.trim(), description || '', priceInt, duration || 'Quy cách chuẩn', image || locality.image || '/images/hero/hcmc-skyline.jpg', sortInt, activeInt]
      );
      return res.json({ success: true, message: 'Đã thêm sản phẩm mới lên Shop!' });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  },

  approveShopItem: (req, res) => {
    const { id, status } = req.body;
    const valid = status === 'rejected' ? 'rejected' : 'approved';
    db.run('UPDATE locality_shops SET approval_status = ?, is_active = ? WHERE id = ? AND locality_id = ?', [valid, valid === 'approved' ? 1 : 0, id, req.params.slug]);
    res.json({ success: true, message: valid === 'approved' ? 'Đã duyệt sản phẩm lên Shop!' : 'Đã từ chối sản phẩm.' });
  },

  deleteShop: (req, res) => {
    db.run('DELETE FROM locality_shops WHERE id = ? AND locality_id = ?', [req.body.id, req.params.slug]);
    res.json({ success: true, message: 'Đã xóa sản phẩm!' });
  },

  // ── 4. Merchants (Chủ bán hàng: Cấp tài khoản & Duyệt đăng bán) ─
  merchantsPage: (req, res) => {
    const locality = getLocalityOr404(req, res);
    if (!locality) return;
    const base = `/dia-phuong/${locality.id}`;
    const merchants = microsite.getLocalityMerchants(locality.id);
    const checkins = db.all('SELECT full_name, COUNT(*) as total, MAX(created_at) as last_at FROM locality_checkins WHERE locality_id = ? GROUP BY visitor_key ORDER BY last_at DESC LIMIT 30', [locality.id]);
    res.render('microsite/admin/merchants', {
      layout: 'microsite/admin/layout',
      title: `Chủ bán hàng & Người dùng — ${locality.name}`,
      adminPage: 'merchants',
      locality, base, user: req.user, merchants, checkins
    });
  },

  createMerchant: (req, res) => {
    try {
      const locality = microsite.getLocalityBySlug(req.params.slug);
      if (!locality) return res.status(404).json({ success: false, message: 'Không tìm thấy địa phương.' });
      const { full_name, email, password, auto_approve } = req.body;
      const cleanEmail = (email || '').trim().toLowerCase();
      if (!full_name || !cleanEmail || !password) {
        return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ họ tên, email và mật khẩu.' });
      }
      if (db.get('SELECT id FROM users WHERE lower(email) = ?', [cleanEmail])) {
        return res.status(400).json({ success: false, message: 'Email này đã tồn tại trong hệ thống.' });
      }
      const status = auto_approve === '1' ? 'approved' : 'unregistered';
      const hash = bcrypt.hashSync(password, 10);
      db.run(
        `INSERT INTO users (id, full_name, email, password, role, is_active, locality_id, merchant_status) VALUES (?, ?, ?, ?, 'merchant', 1, ?, ?)`,
        [uuidv4(), full_name.trim(), cleanEmail, hash, locality.id, status]
      );
      return res.json({ success: true, message: `Đã cấp tài khoản Chủ bán hàng (${cleanEmail}) cho ${locality.name}!` });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  },

  reviewMerchant: (req, res) => {
    const { id, decision, note } = req.body;
    const status = decision === 'approve' ? 'approved' : (decision === 'reject' ? 'rejected' : 'pending');
    db.run(
      `UPDATE users SET merchant_status = ?, merchant_note = ? WHERE id = ? AND locality_id = ? AND role = 'merchant'`,
      [status, note || '', id, req.params.slug]
    );
    res.json({
      success: true,
      message: status === 'approved' ? 'Đã DUYỆT quyền đăng bán cho Chủ gian hàng!' : 'Đã từ chối hồ sơ đăng bán.'
    });
  },

  deleteMerchant: (req, res) => {
    db.run("DELETE FROM users WHERE id = ? AND locality_id = ? AND role = 'merchant'", [req.body.id, req.params.slug]);
    res.json({ success: true, message: 'Đã xóa tài khoản Chủ bán hàng.' });
  },

  // ── 5. Reviews / Community Moderation ───────────────────────────
  reviewsPage: (req, res) => {
    const locality = getLocalityOr404(req, res);
    if (!locality) return;
    const base = `/dia-phuong/${locality.id}`;
    const reviews = microsite.getLocalityReviews(locality.id, 100);
    res.render('microsite/admin/reviews', {
      layout: 'microsite/admin/layout',
      title: `Quản lý Cộng đồng — ${locality.name}`,
      adminPage: 'reviews',
      locality, base, user: req.user, reviews
    });
  },

  deleteReview: (req, res) => {
    db.run('DELETE FROM locality_reviews WHERE id = ? AND locality_id = ?', [req.body.id, req.params.slug]);
    res.json({ success: true, message: 'Đã xóa bài viết cộng đồng.' });
  },

  // ── 6. Support Chat Inbox ───────────────────────────────────────
  chatPage: (req, res) => {
    const locality = getLocalityOr404(req, res);
    if (!locality) return;
    const base = `/dia-phuong/${locality.id}`;
    const threads = microsite.getLocalityChatThreads(locality.id);
    res.render('microsite/admin/chat', {
      layout: 'microsite/admin/layout',
      title: `Hộp thư Hỗ trợ — ${locality.name}`,
      adminPage: 'chat',
      locality, base, user: req.user, threads
    });
  },

  replyChat: (req, res) => {
    const locality = microsite.getLocalityBySlug(req.params.slug);
    if (!locality) return res.status(404).json({ success: false });
    const { visitor_key, message } = req.body;
    if (!visitor_key || !message) return res.status(400).json({ success: false, message: 'Thiếu nội dung.' });
    microsite.addChatMessage({
      localityId: locality.id,
      visitorKey: visitor_key,
      senderName: req.user.full_name || `Admin ${locality.name}`,
      senderRole: 'admin',
      message: message.trim()
    });
    res.json({ success: true, message: 'Đã gửi phản hồi!' });
  },

  // ── 7. Events ───────────────────────────────────────────────────
  eventsPage: (req, res) => {
    const locality = getLocalityOr404(req, res);
    if (!locality) return;
    const base = `/dia-phuong/${locality.id}`;
    const events = db.all('SELECT * FROM locality_events WHERE locality_id = ? ORDER BY is_featured DESC, event_date ASC', [locality.id]);
    res.render('microsite/admin/events', {
      layout: 'microsite/admin/layout',
      title: `Quản lý Sự kiện — ${locality.name}`,
      adminPage: 'events',
      locality, base, user: req.user, events
    });
  },

  saveEvent: (req, res) => {
    try {
      const locality = microsite.getLocalityBySlug(req.params.slug);
      if (!locality) return res.status(404).json({ success: false });
      const { id, title, description, image, location, event_date, is_featured } = req.body;
      if (!title) return res.status(400).json({ success: false, message: 'Vui lòng nhập tên sự kiện.' });
      const featInt = is_featured === '1' || is_featured === 1 ? 1 : 0;

      if (id && db.get('SELECT id FROM locality_events WHERE id = ? AND locality_id = ?', [id, locality.id])) {
        db.run(
          `UPDATE locality_events SET title=?, description=?, image=?, location=?, event_date=?, is_featured=? WHERE id=? AND locality_id=?`,
          [title.trim(), description || '', image || locality.image, location || locality.name, event_date || '2026-12-25T09:00:00', featInt, id, locality.id]
        );
        return res.json({ success: true, message: 'Đã cập nhật sự kiện!' });
      }
      db.run(
        `INSERT INTO locality_events (id, locality_id, title, description, image, location, event_date, is_featured, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [uuidv4(), locality.id, title.trim(), description || '', image || locality.image || '/images/hero/hcmc-skyline.jpg', location || locality.name, event_date || '2026-12-25T09:00:00', featInt]
      );
      return res.json({ success: true, message: 'Đã thêm sự kiện mới!' });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  },

  deleteEvent: (req, res) => {
    db.run('DELETE FROM locality_events WHERE id = ? AND locality_id = ?', [req.body.id, req.params.slug]);
    res.json({ success: true, message: 'Đã xóa sự kiện.' });
  },

  // ── 8. Hero Posters ─────────────────────────────────────────────
  postersPage: (req, res) => {
    const locality = getLocalityOr404(req, res);
    if (!locality) return;
    const base = `/dia-phuong/${locality.id}`;
    const posters = db.all('SELECT * FROM locality_posters WHERE locality_id = ? ORDER BY sort_order ASC', [locality.id]);
    res.render('microsite/admin/posters', {
      layout: 'microsite/admin/layout',
      title: `Poster Hero Trang Chủ — ${locality.name}`,
      adminPage: 'posters',
      locality, base, user: req.user, posters
    });
  },

  savePoster: (req, res) => {
    const locality = microsite.getLocalityBySlug(req.params.slug);
    if (!locality) return res.status(404).json({ success: false });
    const { title, image_url, sort_order } = req.body;
    if (!image_url) return res.status(400).json({ success: false, message: 'Vui lòng nhập hoặc upload ảnh poster.' });
    db.run(
      `INSERT INTO locality_posters (id, locality_id, title, image_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, 1)`,
      [uuidv4(), locality.id, title || locality.name, image_url.trim(), parseInt(sort_order, 10) || 1]
    );
    res.json({ success: true, message: 'Đã thêm Poster mới!' });
  },

  deletePoster: (req, res) => {
    db.run('DELETE FROM locality_posters WHERE id = ? AND locality_id = ?', [req.body.id, req.params.slug]);
    res.json({ success: true, message: 'Đã xóa Poster.' });
  },

  // ── 9. Locality Web Settings ────────────────────────────────────
  settingsPage: (req, res) => {
    const locality = getLocalityOr404(req, res);
    if (!locality) return;
    const base = `/dia-phuong/${locality.id}`;
    res.render('microsite/admin/settings', {
      layout: 'microsite/admin/layout',
      title: `Cài đặt Web — ${locality.name}`,
      adminPage: 'settings',
      locality, base, user: req.user
    });
  },

  saveSettings: (req, res) => {
    const locality = microsite.getLocalityBySlug(req.params.slug);
    if (!locality) return res.status(404).json({ success: false });
    const { name, area, category, duration, open_hours, cost, best_time, checkin_tip, description, story, image } = req.body;
    db.run(
      `UPDATE localities SET name=?, area=?, category=?, duration=?, open_hours=?, cost=?, best_time=?, checkin_tip=?, description=?, story=?, image=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`,
      [name || locality.name, area || locality.area, category || locality.category, duration || locality.duration, open_hours || '', cost || '', best_time || '', checkin_tip || '', description || '', story || '', image || locality.image, locality.id]
    );
    res.json({ success: true, message: 'Đã lưu cài đặt trang địa phương!' });
  },

  // ── 10. MERCHANT PORTAL (/dia-phuong/:slug/merchant) ────────────
  merchantHome: (req, res) => {
    const locality = getLocalityOr404(req, res);
    if (!locality) return;
    const base = `/dia-phuong/${locality.id}`;
    const merchant = microsite.getMerchantById(req.user.id) || req.user;
    const myShops = microsite.getMerchantShops(merchant.id);
    const myBookings = microsite.getMerchantBookings(locality.id, merchant.id);
    const spots = microsite.getLocalitySpots(locality.id);

    res.render('microsite/admin/merchant', {
      layout: false,
      title: `Kênh Chủ Bán Hàng — ${locality.name}`,
      locality, base, merchant, myShops, myBookings, spots
    });
  },

  merchantRegister: (req, res) => {
    const locality = microsite.getLocalityBySlug(req.params.slug);
    if (!locality) return res.status(404).json({ success: false, message: 'Không tìm thấy địa phương.' });
    const { shop_name, shop_phone, shop_category, shop_desc } = req.body;
    if (!shop_name || !shop_phone) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập Tên gian hàng và Số điện thoại liên hệ.' });
    }
    db.run(
      `UPDATE users SET shop_name=?, shop_phone=?, shop_category=?, shop_desc=?, merchant_status='pending', merchant_note='' WHERE id=?`,
      [shop_name.trim(), shop_phone.trim(), shop_category || 'Đặc sản địa phương', shop_desc || '', req.user.id]
    );
    if (req.session.user) req.session.user.merchant_status = 'pending';
    res.json({ success: true, message: 'Đã gửi hồ sơ đăng ký bán hàng! Vui lòng chờ Admin địa phương duyệt.' });
  },

  merchantSaveShop: (req, res) => {
    const locality = microsite.getLocalityBySlug(req.params.slug);
    if (!locality) return res.status(404).json({ success: false, message: 'Không tìm thấy địa phương.' });

    const merchant = microsite.getMerchantById(req.user.id);
    if (!merchant || (merchant.role === 'merchant' && merchant.merchant_status !== 'approved')) {
      return res.status(403).json({
        success: false,
        message: 'Tài khoản của bạn chưa được Admin địa phương duyệt quyền đăng bán!'
      });
    }

    const { id, title, description, price, duration, destination_name, image } = req.body;
    if (!title) return res.status(400).json({ success: false, message: 'Vui lòng nhập tên sản phẩm.' });
    const priceInt = parseInt(price, 10) || 0;

    if (id && db.get('SELECT id FROM locality_shops WHERE id = ? AND merchant_id = ?', [id, merchant.id])) {
      db.run(
        `UPDATE locality_shops SET title=?, description=?, price=?, duration=?, destination_name=?, image=? WHERE id=? AND merchant_id=?`,
        [title.trim(), description || '', priceInt, duration || 'Quy cách chuẩn', destination_name || merchant.shop_name || locality.name, image || locality.image, id, merchant.id]
      );
      return res.json({ success: true, message: 'Đã cập nhật sản phẩm của bạn!' });
    }

    db.run(
      `INSERT INTO locality_shops (id, locality_id, destination_name, title, description, price, duration, image, merchant_id, approval_status, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved', 1)`,
      [uuidv4(), locality.id, destination_name || merchant.shop_name || locality.name, title.trim(), description || '', priceInt, duration || 'Quy cách chuẩn', image || locality.image || '/images/hero/hcmc-skyline.jpg', merchant.id]
    );
    return res.json({ success: true, message: 'Đã đăng bán sản phẩm lên Shop địa phương!' });
  },

  merchantDeleteShop: (req, res) => {
    db.run('DELETE FROM locality_shops WHERE id = ? AND merchant_id = ?', [req.body.id, req.user.id]);
    res.json({ success: true, message: 'Đã xóa sản phẩm!' });
  }
};

module.exports = LocalityAdminController;
