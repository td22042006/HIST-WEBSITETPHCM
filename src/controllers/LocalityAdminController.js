/**
 * Locality Admin & Merchant Portal Controller
 * Mirrors Bình Lợi Admin Panel per-locality (/dia-phuong/:slug/admin/...)
 * + Merchant Registration, Approval & Product Publishing (/dia-phuong/:slug/merchant)
 */
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('../core/database');
const microsite = require('../core/microsite');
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

function getLocalityOr404(req, res) {
  const locality = microsite.getLocalityBySlug(req.params.slug);
  if (!locality) {
    res.redirect('/admin');
    return null;
  }
  return locality;
}

const LocalityAdminController = {
  // ── 0. Image Upload for Locality Admin & Merchant ───────────────
  uploadImage: async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'Chưa chọn tệp hình ảnh để tải lên.' });
      }
      const url = await upload.persistUploadedFile(req.file);
      return res.json({
        success: true,
        message: 'Tải ảnh lên thành công!',
        url
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message || 'Lỗi tải ảnh lên.' });
    }
  },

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
      title: `Dashboard - ${locality.name}`,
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
      title: `Quản lý Địa điểm - ${locality.name}`,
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
      title: `Quản lý Shop & Sản phẩm - ${locality.name}`,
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
      title: `Chủ bán hàng & Người dùng - ${locality.name}`,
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
    const status = decision === 'approve'
      ? 'approved'
      : (decision === 'needs_revision' ? 'needs_revision' : (decision === 'reject' ? 'rejected' : 'pending'));
    const cleanNote = (note || '').trim();
    db.run(
      `UPDATE users SET merchant_status = ?, merchant_note = ?, merchant_feedback = ? WHERE id = ? AND locality_id = ? AND role = 'merchant'`,
      [status, cleanNote, cleanNote, id, req.params.slug]
    );
    const msgMap = {
      approved: 'Đã DUYỆT quyền đăng bán cho Chủ gian hàng!',
      needs_revision: 'Đã gửi nhận xét yêu cầu bổ sung hồ sơ tới Chủ gian hàng!',
      rejected: 'Đã từ chối / thu hồi hồ sơ đăng bán.'
    };
    res.json({
      success: true,
      message: msgMap[status] || 'Đã cập nhật trạng thái hồ sơ.'
    });
  },

  deleteMerchant: (req, res) => {
    db.run("DELETE FROM users WHERE id = ? AND locality_id = ? AND role = 'merchant'", [req.body.id, req.params.slug]);
    res.json({ success: true, message: 'Đã xóa tài khoản Chủ bán hàng.' });
  },

  // ── 5. Reviews / Community Moderation + Fanpage Reply & CSKH Link ─
  reviewsPage: (req, res) => {
    const locality = getLocalityOr404(req, res);
    if (!locality) return;
    const base = `/dia-phuong/${locality.id}`;
    const reviews = microsite.getLocalityReviews(locality.id, 100);
    res.render('microsite/admin/reviews', {
      layout: 'microsite/admin/layout',
      title: `Quản lý Cộng đồng - ${locality.name}`,
      adminPage: 'reviews',
      locality, base, user: req.user, reviews
    });
  },

  replyReviewPublic: (req, res) => {
    const locality = microsite.getLocalityBySlug(req.params.slug);
    if (!locality) return res.status(404).json({ success: false, message: 'Không tìm thấy địa phương.' });
    const { review_id, content } = req.body;
    if (!review_id || !content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập nội dung phản hồi.' });
    }
    const adminName = `Ban Quản Trị ${locality.name.split(/\s[\u2014-]\s|\u2014/)[0].trim()}`;
    const comment = microsite.addReviewComment(
      review_id,
      `admin-${locality.id}`,
      adminName,
      '/images/leco-link-icon.svg',
      content.trim(),
      true
    );
    res.json({ success: true, comment, message: 'Đã đăng phản hồi công khai dưới bài viết!' });
  },

  messageReviewAuthor: (req, res) => {
    const locality = microsite.getLocalityBySlug(req.params.slug);
    if (!locality) return res.status(404).json({ success: false, message: 'Không tìm thấy địa phương.' });
    const { review_id, message, msg_type } = req.body;
    if (!review_id || !message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập nội dung tin nhắn chăm sóc khách hàng.' });
    }
    const review = db.get('SELECT * FROM locality_reviews WHERE id = ? AND locality_id = ?', [review_id, locality.id]);
    if (!review) return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết cộng đồng.' });

    const visitorKey = review.visitor_key || `visitor-${review.id.slice(0, 8)}`;
    if (!review.visitor_key) {
      db.run('UPDATE locality_reviews SET visitor_key = ? WHERE id = ?', [visitorKey, review.id]);
    }
    microsite.addChatMessage({
      localityId: locality.id,
      visitorKey,
      senderName: req.user.full_name || `Ban Quản Trị ${locality.name}`,
      senderRole: 'admin',
      message: message.trim(),
      msgType: msg_type || 'cskh',
      reviewId: review.id
    });
    res.json({
      success: true,
      visitorKey,
      chatUrl: `/dia-phuong/${locality.id}/admin/chat?visitor=${encodeURIComponent(visitorKey)}`,
      message: `Đã gửi tin nhắn CSKH tới ${review.full_name} và đồng bộ vào Hộp thư Hỗ trợ!`
    });
  },

  deleteReview: (req, res) => {
    db.run('DELETE FROM locality_reviews WHERE id = ? AND locality_id = ?', [req.body.id, req.params.slug]);
    res.json({ success: true, message: 'Đã xóa bài viết cộng đồng.' });
  },

  // ── 6. Support Chat Inbox + CSKH & Promo/Event Broadcast ────────
  chatPage: (req, res) => {
    const locality = getLocalityOr404(req, res);
    if (!locality) return;
    const base = `/dia-phuong/${locality.id}`;
    const threads = microsite.getLocalityChatThreads(locality.id);
    const audience = microsite.getLocalityAudienceKeys(locality.id);
    const activeVisitor = req.query.visitor || (threads[0] ? threads[0].visitor_key : '');
    res.render('microsite/admin/chat', {
      layout: 'microsite/admin/layout',
      title: `Hộp thư Hỗ trợ & CSKH - ${locality.name}`,
      adminPage: 'chat',
      locality, base, user: req.user, threads, audience, activeVisitor
    });
  },

  replyChat: (req, res) => {
    const locality = microsite.getLocalityBySlug(req.params.slug);
    if (!locality) return res.status(404).json({ success: false });
    const { visitor_key, message, msg_type } = req.body;
    if (!visitor_key || !message || !message.trim()) return res.status(400).json({ success: false, message: 'Thiếu nội dung.' });
    microsite.addChatMessage({
      localityId: locality.id,
      visitorKey: visitor_key,
      senderName: req.user.full_name || `Admin ${locality.name}`,
      senderRole: 'admin',
      message: message.trim(),
      msgType: msg_type || 'chat'
    });
    res.json({ success: true, message: 'Đã gửi phản hồi!' });
  },

  broadcastChat: (req, res) => {
    const locality = microsite.getLocalityBySlug(req.params.slug);
    if (!locality) return res.status(404).json({ success: false, message: 'Không tìm thấy địa phương.' });
    const { title, message, msg_type, target_keys } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập nội dung thông báo khuyến mãi / sự kiện.' });
    }
    const prefix = msg_type === 'event' ? '🎉 [SỰ KIỆN] ' : (msg_type === 'promo' ? '🎁 [KHUYẾN MÃI] ' : '📢 [THÔNG BÁO] ');
    const fullMsg = title && title.trim() ? `${prefix}${title.trim()}\n${message.trim()}` : `${prefix}${message.trim()}`;
    const count = microsite.broadcastToLocalityVisitors({
      localityId: locality.id,
      senderName: `Ban Quản Trị ${locality.name.split(/\s[\u2014-]\s|\u2014/)[0].trim()}`,
      msgType: msg_type || 'promo',
      message: fullMsg,
      targetKeys: Array.isArray(target_keys) ? target_keys : []
    });
    res.json({ success: true, count, message: count > 0 ? `Đã gửi thông báo tới ${count} du khách!` : 'Chưa có du khách nào tương tác để gửi thông báo.' });
  },

  // ── 7. Events ───────────────────────────────────────────────────
  eventsPage: (req, res) => {
    const locality = getLocalityOr404(req, res);
    if (!locality) return;
    const base = `/dia-phuong/${locality.id}`;
    const events = db.all('SELECT * FROM locality_events WHERE locality_id = ? ORDER BY is_featured DESC, event_date ASC', [locality.id]);
    res.render('microsite/admin/events', {
      layout: 'microsite/admin/layout',
      title: `Quản lý Sự kiện - ${locality.name}`,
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
      title: `Poster Hero Trang Chủ - ${locality.name}`,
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
      title: `Cài đặt Web - ${locality.name}`,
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
      title: `Kênh Chủ Bán Hàng - ${locality.name}`,
      locality, base, merchant, myShops, myBookings, spots
    });
  },

  merchantRegister: (req, res) => {
    const locality = microsite.getLocalityBySlug(req.params.slug);
    if (!locality) return res.status(404).json({ success: false, message: 'Không tìm thấy địa phương.' });
    const {
      full_name, dob, id_card, shop_phone, shop_address,
      shop_name, shop_category, shop_desc, business_license_image, shop_photos
    } = req.body;

    if (!full_name || !dob || !id_card || !shop_name || !shop_phone) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng điền đầy đủ Họ tên, Ngày sinh, Số CCCD, Tên gian hàng và Số điện thoại.'
      });
    }
    if (!business_license_image) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng tải lên ảnh Giấy phép kinh doanh / Chứng nhận HTX/HKD để Admin duyệt hồ sơ.'
      });
    }

    let photosArr = [];
    if (Array.isArray(shop_photos)) {
      photosArr = shop_photos.filter(Boolean);
    } else if (typeof shop_photos === 'string' && shop_photos.trim()) {
      try {
        const parsed = JSON.parse(shop_photos);
        photosArr = Array.isArray(parsed) ? parsed.filter(Boolean) : [shop_photos.trim()];
      } catch {
        photosArr = shop_photos.split(',').map((s) => s.trim()).filter(Boolean);
      }
    }

    db.run(
      `UPDATE users
       SET full_name=?, dob=?, id_card=?, phone=?, shop_phone=?, shop_address=?,
           shop_name=?, shop_category=?, shop_desc=?, business_license_image=?, shop_photos_json=?,
           merchant_status='pending', merchant_note='', merchant_feedback=''
       WHERE id=?`,
      [
        full_name.trim(), dob.trim(), id_card.trim(), shop_phone.trim(), shop_phone.trim(), (shop_address || '').trim(),
        shop_name.trim(), (shop_category || 'Đặc sản OCOP & Workshop').trim(), (shop_desc || '').trim(),
        business_license_image.trim(), JSON.stringify(photosArr), req.user.id
      ]
    );
    if (req.session.user) {
      req.session.user.full_name = full_name.trim();
      req.session.user.merchant_status = 'pending';
      req.session.user.shop_name = shop_name.trim();
    }
    res.json({ success: true, message: 'Đã gửi hồ sơ đăng ký bán hàng đầy đủ! Vui lòng chờ Admin địa phương thẩm định và duyệt.' });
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
