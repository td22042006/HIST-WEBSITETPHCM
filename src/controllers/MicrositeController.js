/**
 * Microsite Controller — Full Bình Lợi Feature Parity
 */
const microsite = require('../core/microsite');
const db = require('../core/database');

function resolveLocalityOrRedirect(req, res) {
  const locality = microsite.getLocalityBySlug(req.params.slug);
  if (!locality) {
    res.redirect('/dia-phuong');
    return null;
  }
  if (locality.external_url && /^https?:\/\//i.test(locality.external_url)) {
    res.redirect(locality.external_url);
    return null;
  }
  return locality;
}

function getVisitorContext(req) {
  const sessionVisitor = req.session && req.session.visitor ? req.session.visitor : null;
  const freshVisitor = sessionVisitor ? microsite.getVisitorById(sessionVisitor.id) : null;
  const visitorKey = freshVisitor ? freshVisitor.id : (req.sessionID || 'guest');
  return { visitor: freshVisitor, visitorKey };
}

function buildCommonLocals(req, locality, activePage, title) {
  const { visitor, visitorKey } = getVisitorContext(req);
  const siteData = db.getPublicSiteData();
  const base = `/dia-phuong/${locality.id}`;
  const reqOrigin = `${req.protocol}://${req.get('host')}`;
  return {
    layout: 'microsite/layout',
    locality,
    siteData,
    visitor,
    visitorKey,
    user: visitor,
    base,
    baseUrl: reqOrigin + base,
    currentPath: req.path,
    activePage,
    title
  };
}

const MicrositeController = {
  // ── 1. Homepage (Bình Lợi exact structure) ─────────────────────
  home: (req, res) => {
    const locality = resolveLocalityOrRedirect(req, res);
    if (!locality) return;

    const ctx = buildCommonLocals(req, locality, 'home', `${locality.name} — LECO-LINK`);
    const posters = microsite.getLocalityPosters(locality.id);
    const featured = microsite.getLocalitySpots(locality.id);
    const stats = microsite.getLocalityStats(locality.id);
    const events = microsite.getLocalityEvents(locality.id);
    const nextEvent = events.find(e => e.is_featured === 1) || events[0] || null;
    const otherEvents = events.filter(e => !nextEvent || e.id !== nextEvent.id);
    const reviews = microsite.getLocalityReviews(locality.id, 5, ctx.visitorKey);

    res.render('microsite/home', {
      ...ctx,
      posters, featured, stats, nextEvent, otherEvents, reviews
    });
  },

  // ── 2. Explore List & Detail & Audio ────────────────────────────
  exploreList: (req, res) => {
    const locality = resolveLocalityOrRedirect(req, res);
    if (!locality) return;

    const currentType = req.query.type || '';
    const searchQuery = req.query.q || '';
    const destinations = microsite.getLocalitySpots(locality.id, currentType || 'all', searchQuery);
    const ctx = buildCommonLocals(req, locality, 'explore', `Khám phá ${locality.name}`);

    res.render('microsite/explore_list', {
      ...ctx,
      destinations, currentType, searchQuery
    });
  },

  exploreShow: (req, res) => {
    const locality = resolveLocalityOrRedirect(req, res);
    if (!locality) return;

    const dest = microsite.getSpotBySlug(locality.id, req.params.spotSlug);
    if (!dest) return res.redirect(`/dia-phuong/${locality.id}/kham-pha`);

    const ctx = buildCommonLocals(req, locality, 'explore', `${dest.name} — ${locality.name}`);
    const interaction = microsite.getSpotInteraction(dest.id, ctx.visitorKey);
    const related = microsite.getLocalitySpots(locality.id).filter(s => s.id !== dest.id).slice(0, 3);
    let galleryImages = [];
    try { galleryImages = JSON.parse(dest.gallery_json || '[]'); } catch (e) { galleryImages = []; }
    if (galleryImages.length === 0) {
      let locGallery = [];
      try { locGallery = JSON.parse(locality.gallery_json || '[]'); } catch (e) { locGallery = []; }
      galleryImages = [...new Set([dest.cover_image, ...locGallery, locality.image].filter(Boolean))];
    }

    res.render('microsite/explore_show', {
      ...ctx,
      dest, related, galleryImages,
      hasLiked: interaction.hasLiked,
      hasSaved: interaction.hasSaved,
      totalLikes: interaction.totalLikes
    });
  },

  exploreAudio: (req, res) => {
    const locality = resolveLocalityOrRedirect(req, res);
    if (!locality) return;

    const dest = microsite.getSpotBySlug(locality.id, req.params.spotSlug);
    if (!dest) return res.redirect(`/dia-phuong/${locality.id}/kham-pha`);

    const ctx = buildCommonLocals(req, locality, 'explore', `Thuyết minh: ${dest.name}`);
    res.render('microsite/explore_audio', { ...ctx, dest });
  },

  // ── 3. Shop & Workshops ─────────────────────────────────────────
  shopList: (req, res) => {
    const locality = resolveLocalityOrRedirect(req, res);
    if (!locality) return;

    const searchQuery = req.query.q || '';
    const workshops = microsite.getLocalityShops(locality.id, searchQuery);
    const ctx = buildCommonLocals(req, locality, 'shops', `Shop & Đặc sản ${locality.name}`);
    res.render('microsite/shop_list', { ...ctx, workshops, searchQuery });
  },

  shopShow: (req, res) => {
    const locality = resolveLocalityOrRedirect(req, res);
    if (!locality) return;

    const workshop = microsite.getShopById(locality.id, req.params.shopId);
    if (!workshop) return res.redirect(`/dia-phuong/${locality.id}/shop`);

    const ctx = buildCommonLocals(req, locality, 'shops', `${workshop.title} — Shop ${locality.name}`);
    const userBookings = microsite.getVisitorShopBookings(locality.id, ctx.visitorKey)
      .filter(b => b.shop_id === workshop.id);

    res.render('microsite/shop_show', { ...ctx, workshop, userBookings });
  },

  myShops: (req, res) => {
    const locality = resolveLocalityOrRedirect(req, res);
    if (!locality) return;

    const ctx = buildCommonLocals(req, locality, 'shops', `Đơn đặt của tôi — ${locality.name}`);
    const bookings = microsite.getVisitorShopBookings(locality.id, ctx.visitorKey);
    res.render('microsite/my_shops', { ...ctx, bookings });
  },

  bookShop: (req, res) => {
    try {
      const locality = microsite.getLocalityBySlug(req.params.slug);
      if (!locality) return res.status(404).json({ success: false, message: 'Không tìm thấy địa phương.' });
      const { visitor, visitorKey } = getVisitorContext(req);
      const { shop_id, full_name, phone, quantity, booking_date, note } = req.body;
      const shop = microsite.getShopById(locality.id, shop_id);
      if (!shop) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm.' });

      const bookingId = microsite.createShopBooking({
        localityId: locality.id,
        shopId: shop.id,
        visitorKey,
        fullName: (full_name || (visitor && visitor.full_name) || 'Du khách').trim(),
        phone: (phone || '').trim(),
        quantity: Math.max(1, parseInt(quantity, 10) || 1),
        bookingDate: booking_date || new Date().toISOString().split('T')[0],
        note: note || ''
      });
      res.json({ success: true, bookingId, message: 'Đặt lịch / Đặt hàng thành công!' });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  cancelShopBooking: (req, res) => {
    const { visitorKey } = getVisitorContext(req);
    microsite.cancelShopBooking(req.body.booking_id, visitorKey);
    res.json({ success: true, message: 'Đã hủy đơn đặt.' });
  },

  // ── 4. Community Reviews ────────────────────────────────────────
  reviews: (req, res) => {
    const locality = resolveLocalityOrRedirect(req, res);
    if (!locality) return;

    const ctx = buildCommonLocals(req, locality, 'reviews', `Cộng đồng ${locality.name}`);
    const reviews = microsite.getLocalityReviews(locality.id, 50, ctx.visitorKey);
    const destinations = microsite.getLocalitySpots(locality.id);
    res.render('microsite/reviews', { ...ctx, reviews, destinations });
  },

  createReview: (req, res) => {
    try {
      const locality = microsite.getLocalityBySlug(req.params.slug);
      if (!locality) return res.status(404).json({ success: false, message: 'Không tìm thấy địa phương.' });
      const { visitor, visitorKey } = getVisitorContext(req);
      const { full_name, content, rating, destination_id, image_url } = req.body;
      if (!content || !content.trim()) {
        return res.status(400).json({ success: false, message: 'Vui lòng nhập nội dung chia sẻ.' });
      }
      const images = [];
      if (image_url && image_url.trim()) images.push(image_url.trim());
      if (req.file) images.push('/uploads/' + req.file.filename);

      const created = microsite.createReview({
        locality_id: locality.id,
        spot_id: destination_id || null,
        visitor_key: visitorKey,
        full_name: (full_name || (visitor && visitor.full_name) || 'Du khách').trim(),
        avatar: visitor ? visitor.avatar : undefined,
        rating: Math.min(5, Math.max(1, parseInt(rating, 10) || 5)),
        content: content.trim(),
        images
      });
      res.json({ success: true, review: created, message: 'Đăng bài check-in thành công!' });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  toggleReviewLike: (req, res) => {
    const { visitorKey } = getVisitorContext(req);
    const result = microsite.toggleReviewLike(req.body.review_id, visitorKey);
    res.json({ success: true, ...result });
  },

  addReviewComment: (req, res) => {
    const { visitor, visitorKey } = getVisitorContext(req);
    const { review_id, content, full_name } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập bình luận.' });
    }
    const comment = microsite.addReviewComment(
      review_id,
      visitorKey,
      (full_name || (visitor && visitor.full_name) || 'Du khách').trim(),
      visitor ? visitor.avatar : '',
      content.trim()
    );
    res.json({ success: true, comment });
  },

  deleteReview: (req, res) => {
    const { visitorKey } = getVisitorContext(req);
    const ok = microsite.deleteReview(req.body.review_id, visitorKey);
    res.json({ success: ok });
  },

  // ── 5. Spot Like / Save APIs ────────────────────────────────────
  toggleSpotLike: (req, res) => {
    const { visitorKey } = getVisitorContext(req);
    const result = microsite.toggleSpotLike(req.body.spot_id, visitorKey);
    res.json({ success: true, ...result });
  },

  toggleSpotSave: (req, res) => {
    const { visitorKey } = getVisitorContext(req);
    const result = microsite.toggleSpotSave(req.body.spot_id, visitorKey);
    res.json({ success: true, ...result });
  },

  // ── 6. Journey & Onboarding ─────────────────────────────────────
  journeyHome: (req, res) => {
    const locality = resolveLocalityOrRedirect(req, res);
    if (!locality) return;
    const { visitorKey } = getVisitorContext(req);
    const journeys = microsite.getVisitorJourneys(locality.id, visitorKey);
    if (journeys.length > 0) {
      return res.redirect(`/dia-phuong/${locality.id}/hanh-trinh-cua-toi`);
    }
    return res.redirect(`/dia-phuong/${locality.id}/onboarding`);
  },

  onboarding: (req, res) => {
    const locality = resolveLocalityOrRedirect(req, res);
    if (!locality) return;
    const ctx = buildCommonLocals(req, locality, 'journey', `Tạo Hành Trình ${locality.name}`);
    const destinations = microsite.getLocalitySpots(locality.id);
    res.render('microsite/onboarding', { ...ctx, destinations });
  },

  generateJourney: (req, res) => {
    const locality = microsite.getLocalityBySlug(req.params.slug);
    if (!locality) return res.status(404).json({ success: false });
    const { visitorKey } = getVisitorContext(req);
    const { vibe, duration, pace, spot_ids } = req.body;
    const journey = microsite.createOrGenerateJourney({
      localityId: locality.id,
      visitorKey,
      vibe,
      duration,
      pace,
      spotIds: spot_ids
    });
    res.json({ success: true, journey, redirectUrl: `/dia-phuong/${locality.id}/hanh-trinh-cua-toi` });
  },

  addSpotToJourney: (req, res) => {
    const locality = microsite.getLocalityBySlug(req.params.slug);
    if (!locality) return res.status(404).json({ success: false });
    const { visitorKey } = getVisitorContext(req);
    const journey = microsite.addSpotToActiveJourney(locality.id, visitorKey, req.body.spot_id);
    res.json({ success: Boolean(journey), message: 'Đã thêm điểm đến vào hành trình của bạn!' });
  },

  myJourney: (req, res) => {
    const locality = resolveLocalityOrRedirect(req, res);
    if (!locality) return;
    const ctx = buildCommonLocals(req, locality, 'journey', `Hành Trình Tại ${locality.name}`);
    const journeys = microsite.getVisitorJourneys(locality.id, ctx.visitorKey);
    const activeJourney = journeys[0] || null;
    res.render('microsite/journey', { ...ctx, journeys, activeJourney });
  },

  toggleJourneyLock: (req, res) => {
    const { visitorKey } = getVisitorContext(req);
    const result = microsite.toggleJourneyLock(req.body.journey_id, visitorKey);
    res.json({ success: Boolean(result), ...(result || {}) });
  },

  toggleJourneyStop: (req, res) => {
    const { visitorKey } = getVisitorContext(req);
    const stops = microsite.toggleJourneyStopComplete(req.body.journey_id, visitorKey, req.body.spot_id);
    res.json({ success: Boolean(stops), stops });
  },

  deleteJourney: (req, res) => {
    const { visitorKey } = getVisitorContext(req);
    microsite.deleteJourney(req.body.journey_id, visitorKey);
    res.json({ success: true });
  },

  // ── 7. Events ───────────────────────────────────────────────────
  eventShow: (req, res) => {
    const locality = resolveLocalityOrRedirect(req, res);
    if (!locality) return;
    const event = microsite.getEventById(locality.id, req.params.eventId);
    if (!event) return res.redirect(`/dia-phuong/${locality.id}/`);
    const ctx = buildCommonLocals(req, locality, 'home', `${event.title} — ${locality.name}`);
    res.render('microsite/event_show', { ...ctx, event });
  },

  // ── 8. Map ──────────────────────────────────────────────────────
  mapPage: (req, res) => {
    const locality = resolveLocalityOrRedirect(req, res);
    if (!locality) return;
    const ctx = buildCommonLocals(req, locality, 'map', `Bản đồ ${locality.name}`);
    const spots = microsite.getLocalitySpots(locality.id);
    const shops = microsite.getLocalityShops(locality.id);
    res.render('microsite/map', { ...ctx, spots, shops });
  },

  // ── 9. Check-in QR & Passport ───────────────────────────────────
  checkinPage: (req, res) => {
    const locality = resolveLocalityOrRedirect(req, res);
    if (!locality) return;
    const ctx = buildCommonLocals(req, locality, 'checkin', `Check-in QR — ${locality.name}`);
    const spots = microsite.getLocalitySpots(locality.id);
    const dest = req.query.dest ? microsite.getSpotBySlug(locality.id, req.query.dest) : null;
    res.render('microsite/checkin', { ...ctx, spots, dest });
  },

  checkinApi: (req, res) => {
    const locality = microsite.getLocalityBySlug(req.params.slug);
    if (!locality) return res.status(404).json({ success: false, message: 'Không tìm thấy địa phương.' });
    const { visitor, visitorKey } = getVisitorContext(req);
    const result = microsite.performCheckin({
      localityId: locality.id,
      spotSlugOrId: req.body.code || req.body.spot_id,
      visitorKey,
      fullName: visitor ? visitor.full_name : 'Du khách',
      lat: parseFloat(req.body.lat) || 0,
      lng: parseFloat(req.body.lng) || 0
    });
    res.json(result);
  },

  passportPage: (req, res) => {
    const locality = resolveLocalityOrRedirect(req, res);
    if (!locality) return;
    const ctx = buildCommonLocals(req, locality, 'passport', `Hộ Chiếu Du Khách — ${locality.name}`);
    const history = microsite.getVisitorCheckins(locality.id, ctx.visitorKey);
    const totalSpots = microsite.getLocalitySpots(locality.id).length || 4;
    const xp = (ctx.visitor ? ctx.visitor.xp : 120) + history.reduce((acc, h) => acc + (h.points || 50), 0);
    const level = Math.floor(xp / 200) + 1;
    const progress = Math.round(((xp % 200) / 200) * 100);
    const allBadges = [
      { id: 'first-step', name: 'Khởi hành đầu tiên', icon: '🌱', unlocked: history.length >= 1 },
      { id: 'explorer', name: `Thổ địa ${locality.name}`, icon: '🧭', unlocked: history.length >= 2 },
      { id: 'master', name: 'Chinh phục trọn vẹn', icon: '🏆', unlocked: history.length >= totalSpots },
      { id: 'storyteller', name: 'Người kể chuyện', icon: '📸', unlocked: true },
      { id: 'local-lover', name: 'Tín đồ Bản địa', icon: '❤️', unlocked: xp >= 200 },
      { id: 'vip', name: 'Đại sứ LECO-LINK', icon: '🌟', unlocked: level >= 3 }
    ];
    res.render('microsite/passport', { ...ctx, history, xp, level, nextLevelXp: level * 200, progress, allBadges });
  },

  // ── 10. Visitor Auth, Profile, Support Chat ─────────────────────
  loginPage: (req, res) => {
    const locality = resolveLocalityOrRedirect(req, res);
    if (!locality) return;
    const ctx = buildCommonLocals(req, locality, 'auth', `Đăng nhập — ${locality.name}`);
    res.render('microsite/login', { ...ctx, error: req.query.error || '' });
  },

  handleLogin: (req, res) => {
    const locality = microsite.getLocalityBySlug(req.params.slug);
    if (!locality) return res.redirect('/dia-phuong');
    if (req.body.demo === '1') {
      const user = microsite.getOrCreateDemoVisitor();
      req.session.visitor = { id: user.id, full_name: user.full_name, email: user.email, avatar: user.avatar };
      return res.redirect(`/dia-phuong/${locality.id}/`);
    }
    const { user, error } = microsite.registerOrLoginVisitor(req.body);
    if (error || !user) {
      return res.redirect(`/dia-phuong/${locality.id}/dang-nhap?error=${encodeURIComponent(error || 'Lỗi đăng nhập')}`);
    }
    req.session.visitor = { id: user.id, full_name: user.full_name, email: user.email, avatar: user.avatar };
    res.redirect(`/dia-phuong/${locality.id}/`);
  },

  logout: (req, res) => {
    if (req.session) delete req.session.visitor;
    res.redirect(`/dia-phuong/${req.params.slug}/`);
  },

  profilePage: (req, res) => {
    const locality = resolveLocalityOrRedirect(req, res);
    if (!locality) return;
    const ctx = buildCommonLocals(req, locality, 'profile', `Hồ sơ du khách — ${locality.name}`);
    const checkins = microsite.getVisitorCheckins(locality.id, ctx.visitorKey);
    const journeys = microsite.getVisitorJourneys(locality.id, ctx.visitorKey);
    const bookings = microsite.getVisitorShopBookings(locality.id, ctx.visitorKey);
    res.render('microsite/profile', { ...ctx, checkins, journeys, bookings });
  },

  chatPage: (req, res) => {
    const locality = resolveLocalityOrRedirect(req, res);
    if (!locality) return;
    const ctx = buildCommonLocals(req, locality, 'chat', `Hộp thư Hỗ trợ — ${locality.name}`);
    const messages = microsite.getChatMessages(locality.id, ctx.visitorKey);
    res.render('microsite/chat', { ...ctx, messages });
  },

  chatGetApi: (req, res) => {
    const { visitorKey } = getVisitorContext(req);
    const data = microsite.getChatMessages(req.params.slug, visitorKey);
    res.json({ success: true, data });
  },

  chatSendApi: (req, res) => {
    const { visitor, visitorKey } = getVisitorContext(req);
    const msgText = (req.body.message || '').trim();
    if (!msgText) return res.status(400).json({ success: false, message: 'Vui lòng nhập nội dung.' });

    const saved = microsite.addChatMessage({
      localityId: req.params.slug,
      visitorKey,
      senderName: visitor ? visitor.full_name : 'Du khách',
      senderRole: 'visitor',
      message: msgText
    });

    // Auto-reply from local support team for instant realistic responsiveness
    const locality = microsite.getLocalityBySlug(req.params.slug);
    const locName = locality ? locality.name : 'địa phương';
    const reply = microsite.addChatMessage({
      localityId: req.params.slug,
      visitorKey,
      senderName: `Ban Quản Trị ${locName}`,
      senderRole: 'admin',
      message: `Cảm ơn bạn đã liên hệ ${locName}! Yêu cầu "${msgText}" đã được ghi nhận. Bạn có thể xem thêm gợi ý tại mục Khám phá hoặc Bản đồ nhé.`
    });

    res.json({ success: true, message: saved, autoReply: reply });
  },

  realtimeStatsApi: (req, res) => {
    const stats = microsite.getLocalityStats(req.params.slug);
    res.json({ success: true, stats });
  }
};

module.exports = MicrositeController;
