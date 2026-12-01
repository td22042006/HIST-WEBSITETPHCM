/**
 * Microsite Controller
 * Handles all /dia-phuong/:slug/... routes for locality microsites
 */
const microsite = require('../core/microsite');
const db = require('../core/database');

const MicrositeController = {
  // ── Home Page ───────────────────────────────────────────────────
  home: (req, res) => {
    const locality = microsite.getLocalityBySlug(req.params.slug);
    if (!locality) return res.redirect('/dia-phuong');
    if (locality.external_url && /^https?:\/\//i.test(locality.external_url)) {
      return res.redirect(locality.external_url);
    }

    const spots = microsite.getLocalitySpots(locality.id);
    const reviews = microsite.getLocalityReviews(locality.id, 5);
    const posters = microsite.getLocalityPosters(locality.id);
    const stats = microsite.getLocalityStats(locality.id);
    const siteData = db.getPublicSiteData();

    res.render('microsite/home', {
      layout: 'microsite/layout',
      locality, spots, reviews, posters, stats, siteData,
      activePage: 'home',
      title: `${locality.name} — LECO-LINK`
    });
  },

  // ── Explore List ────────────────────────────────────────────────
  exploreList: (req, res) => {
    const locality = microsite.getLocalityBySlug(req.params.slug);
    if (!locality) return res.redirect('/dia-phuong');
    if (locality.external_url && /^https?:\/\//i.test(locality.external_url)) {
      return res.redirect(locality.external_url);
    }

    const typeFilter = req.query.type || 'all';
    const spots = microsite.getLocalitySpots(locality.id, typeFilter);
    const allSpots = microsite.getLocalitySpots(locality.id);
    const types = [...new Set(allSpots.map(s => s.type).filter(Boolean))];
    const siteData = db.getPublicSiteData();

    res.render('microsite/explore_list', {
      layout: 'microsite/layout',
      locality, spots, types, typeFilter, siteData,
      activePage: 'explore',
      title: `Khám phá ${locality.name} — LECO-LINK`
    });
  },

  // ── Explore Detail ──────────────────────────────────────────────
  exploreShow: (req, res) => {
    const locality = microsite.getLocalityBySlug(req.params.slug);
    if (!locality) return res.redirect('/dia-phuong');

    const spot = microsite.getSpotBySlug(locality.id, req.params.spotSlug);
    if (!spot) return res.redirect(`/dia-phuong/${locality.id}/kham-pha`);

    const allSpots = microsite.getLocalitySpots(locality.id);
    const related = allSpots.filter(s => s.id !== spot.id).slice(0, 3);
    const siteData = db.getPublicSiteData();

    // Parse gallery
    let gallery = [];
    try { gallery = JSON.parse(spot.gallery_json || '[]'); } catch (e) { gallery = []; }

    res.render('microsite/explore_show', {
      layout: 'microsite/layout',
      locality, spot, related, gallery, siteData,
      activePage: 'explore',
      title: `${spot.name} — ${locality.name}`
    });
  },

  // ── Reviews / Community ─────────────────────────────────────────
  reviews: (req, res) => {
    const locality = microsite.getLocalityBySlug(req.params.slug);
    if (!locality) return res.redirect('/dia-phuong');
    if (locality.external_url && /^https?:\/\//i.test(locality.external_url)) {
      return res.redirect(locality.external_url);
    }

    const reviews = microsite.getLocalityReviews(locality.id, 50);
    const stats = microsite.getLocalityStats(locality.id);
    const siteData = db.getPublicSiteData();

    res.render('microsite/reviews', {
      layout: 'microsite/layout',
      locality, reviews, stats, siteData,
      activePage: 'reviews',
      title: `Cộng đồng ${locality.name} — LECO-LINK`
    });
  },

  // ── Submit Review API ───────────────────────────────────────────
  submitReview: (req, res) => {
    try {
      const locality = microsite.getLocalityBySlug(req.params.slug);
      if (!locality) return res.status(404).json({ success: false, message: 'Không tìm thấy địa phương.' });

      const { full_name, content, rating } = req.body;
      if (!full_name || !content) {
        return res.status(400).json({ success: false, message: 'Vui lòng nhập tên và nội dung.' });
      }

      const ratingInt = Math.min(5, Math.max(1, parseInt(rating, 10) || 5));
      microsite.submitLocalityReview({
        locality_id: locality.id,
        full_name: full_name.trim(),
        content: content.trim(),
        rating: ratingInt
      });

      return res.json({ success: true, message: 'Cảm ơn bạn đã gửi đánh giá!' });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Lỗi: ' + err.message });
    }
  },

  // ── Map Page ────────────────────────────────────────────────────
  mapPage: (req, res) => {
    const locality = microsite.getLocalityBySlug(req.params.slug);
    if (!locality) return res.redirect('/dia-phuong');
    if (locality.external_url && /^https?:\/\//i.test(locality.external_url)) {
      return res.redirect(locality.external_url);
    }

    const spots = microsite.getLocalitySpots(locality.id);
    const siteData = db.getPublicSiteData();

    res.render('microsite/map', {
      layout: 'microsite/layout',
      locality, spots, siteData,
      activePage: 'map',
      title: `Bản đồ ${locality.name} — LECO-LINK`
    });
  }
};

module.exports = MicrositeController;
