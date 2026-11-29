const { v4: uuidv4 } = require('uuid');
const db = require('../core/database');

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
    const related = siteData.localities.filter((l) => l.id !== locality.id).slice(0, 3);
    res.render('pages/locality_detail', {
      layout: 'layouts/main',
      activePage: 'localities',
      title: `${locality.name} — LECO-LINK`,
      siteData,
      locality,
      related
    });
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
  }
};

module.exports = HomeController;
