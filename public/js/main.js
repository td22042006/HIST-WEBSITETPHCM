/**
 * main.js — Controller chính cho Frontend LECO-LINK (Node.js + EJS Backend Data)
 */
'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const data = window.LECO_SITE_DATA || {};

  initNavbar();
  initHamburgerMenu();
  initDestinationsCarousel();
  initCityVisualTabs(data.localities || []);
  initReviewsCarousel(data.reviews || []);
  initSearch();
  initLangSwitcher(data.settings || {});
  initModal();
  initRevealAnimations();
  initScrollSpy();
});

/* ============================================================
   1. OCOP & DESTINATIONS MODAL HANDLERS
   ============================================================ */
function initOcopModalHandlers(items) {
  const grid = document.getElementById('ocop-grid');
  if (!grid || items.length === 0) return;

  grid.querySelectorAll('.ocop-item').forEach((el) => {
    const open = () => {
      const found = items.find((i) => i.id === el.dataset.ocopId);
      if (found) {
        openDetailModal({
          tag: `${found.badge} • ${found.origin}`,
          title: found.name,
          meta: [`⭐ Đánh giá: ${found.stars}/5 sao`, `📍 Xuất xứ: ${found.origin}`],
          desc: found.description,
          highlights: found.highlights || [],
          image: found.image,
          fallbackImage: found.fallbackImage || found.image
        });
      }
    };
    el.addEventListener('click', open);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });
  });
}

function initDestinationModalHandlers(items) {
  const track = document.getElementById('dest-carousel');
  if (!track || items.length === 0) return;

  track.querySelectorAll('.dest-card').forEach((card) => {
    card.addEventListener('click', () => {
      const found = items.find((i) => i.id === card.dataset.destId);
      if (found) {
        openDetailModal({
          tag: `${found.category} • ${found.area}`,
          title: found.name,
          meta: [`⏱️ ${found.duration}`, `✨ ${found.highlightLabel || found.area}`],
          desc: found.description,
          highlights: found.spots || [],
          image: found.image,
          fallbackImage: found.fallbackImage || found.image
        });
      }
    });
  });
}

/* ============================================================
   2. NAVBAR & MOBILE DRAWER
   ============================================================ */
function initNavbar() {
  const navbar = document.querySelector('.navbar-main');
  if (!navbar) return;
  const onScroll = () => navbar.classList.toggle('scrolled', window.scrollY > 20);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function initHamburgerMenu() {
  const hamburger = document.querySelector('.hamburger');
  const mobileMenu = document.querySelector('.nav-mobile-menu');
  if (!hamburger || !mobileMenu) return;

  const closeMenu = () => {
    hamburger.classList.remove('active');
    mobileMenu.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('no-scroll');
  };

  hamburger.addEventListener('click', () => {
    const isOpen = hamburger.classList.toggle('active');
    mobileMenu.classList.toggle('open', isOpen);
    hamburger.setAttribute('aria-expanded', String(isOpen));
    document.body.classList.toggle('no-scroll', isOpen);
  });

  mobileMenu.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileMenu.classList.contains('open')) closeMenu();
  });
}

/* ============================================================
   3. DESTINATIONS CAROUSEL
   ============================================================ */
function initDestinationsCarousel() {
  const track = document.getElementById('dest-carousel');
  const prevBtn = document.getElementById('dest-prev');
  const nextBtn = document.getElementById('dest-next');
  const dotsWrap = document.getElementById('dest-dots');
  if (!track) return;

  const cards = track.querySelectorAll('.dest-card');
  if (cards.length === 0) return;

  let current = 0;
  let timer = null;

  const getVisible = () => {
    if (window.innerWidth <= 768) return 1;
    if (window.innerWidth <= 1024) return 2;
    return 4;
  };

  const maxIndex = () => Math.max(0, cards.length - getVisible());

  const buildDots = () => {
    if (!dotsWrap) return;
    dotsWrap.innerHTML = '';
    const total = maxIndex() + 1;
    for (let i = 0; i < total; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'carousel-dot' + (i === current ? ' active' : '');
      btn.setAttribute('aria-label', `Nhóm địa phương ${i + 1}`);
      btn.addEventListener('click', () => goTo(i));
      dotsWrap.appendChild(btn);
    }
  };

  const update = () => {
    current = Math.min(current, maxIndex());
    const cardWidth = cards[0].getBoundingClientRect().width;
    const gap = 20;
    track.style.transform = `translateX(-${current * (cardWidth + gap)}px)`;

    if (dotsWrap) {
      dotsWrap.querySelectorAll('.carousel-dot').forEach((d, idx) => {
        d.classList.toggle('active', idx === current);
      });
    }
  };

  const goTo = (index) => {
    const max = maxIndex();
    current = index > max ? 0 : index < 0 ? max : index;
    update();
  };

  prevBtn?.addEventListener('click', () => goTo(current - 1));
  nextBtn?.addEventListener('click', () => goTo(current + 1));

  let startX = 0;
  track.addEventListener('touchstart', (e) => { startX = e.changedTouches[0].clientX; }, { passive: true });
  track.addEventListener('touchend', (e) => {
    const diff = startX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 45) goTo(diff > 0 ? current + 1 : current - 1);
  }, { passive: true });

  const startAuto = () => {
    clearInterval(timer);
    timer = setInterval(() => goTo(current + 1), 5000);
  };

  track.parentElement?.addEventListener('mouseenter', () => clearInterval(timer));
  track.parentElement?.addEventListener('mouseleave', startAuto);

  window.addEventListener('resize', () => {
    buildDots();
    update();
  });

  buildDots();
  update();
  startAuto();
}

/* ============================================================
   4. SECTION 3 — CITY PHOTO / REAL LEAFLET MAP (Feedback 2)
   ============================================================ */
function initCityVisualTabs(localities) {
  const tabBtns = document.querySelectorAll('[data-city-tab]');
  const panes = document.querySelectorAll('[data-city-pane]');
  const titleEl = document.getElementById('map-pin-title');
  const tagEl = document.getElementById('map-pin-tag');
  const descEl = document.getElementById('map-pin-desc');
  const resetBtn = document.getElementById('map-reset-btn');

  let leafletMap = null;
  const markers = [];

  const ensureMapInitialized = () => {
    const mapContainer = document.getElementById('hcmc-leaflet-map');
    if (!mapContainer || typeof L === 'undefined') return;

    if (!leafletMap) {
      leafletMap = L.map(mapContainer, {
        center: [10.74, 106.70],
        zoom: 10,
        zoomControl: true,
        scrollWheelZoom: false
      });

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19
      }).addTo(leafletMap);

      localities.forEach((loc, index) => {
        const lat = parseFloat(loc.lat);
        const lng = parseFloat(loc.lng);
        if (Number.isNaN(lat) || Number.isNaN(lng)) return;

        const icon = L.divIcon({
          className: 'custom-leco-pin',
          html: `<div class="leco-pin-dot ${index === 0 ? 'active' : ''}" data-pin-marker="${loc.id}"><i class="fa-solid fa-location-dot"></i></div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 28],
          popupAnchor: [0, -28]
        });

        const marker = L.marker([lat, lng], { icon }).addTo(leafletMap);
        const pinTitle = loc.pin_title || loc.name;
        const pinTag = loc.pin_tag || loc.category;
        const pinDesc = loc.pin_desc || loc.description;
        const locHref = loc.external_url ? loc.external_url : `/dia-phuong/${loc.id}`;
        const extAttr = loc.external_url ? 'target="_blank" rel="noopener noreferrer"' : '';

        marker.bindPopup(`
          <div style="font-family:'Lexend Deca',sans-serif;min-width:170px;">
            <strong style="color:#922724;font-size:13px;">${pinTitle}</strong>
            <div style="font-size:11px;color:#1E5A3E;font-weight:600;margin:2px 0 4px;">${pinTag}</div>
            <div style="font-size:11px;color:#475569;line-height:1.4;margin-bottom:6px;">${pinDesc}</div>
            <a href="${locHref}" ${extAttr} style="color:#922724;font-weight:700;font-size:11.5px;text-decoration:none;">Khám phá →</a>
          </div>
        `);

        marker.on('click', () => {
          document.querySelectorAll('.leco-pin-dot').forEach((d) => d.classList.remove('active'));
          const activeDot = document.querySelector(`[data-pin-marker="${loc.id}"]`);
          activeDot?.classList.add('active');
          if (titleEl) titleEl.textContent = pinTitle;
          if (tagEl) tagEl.textContent = pinTag;
          if (descEl) descEl.textContent = pinDesc;
          leafletMap.flyTo([lat, lng], 12, { duration: 0.7 });
        });

        markers.push(marker);
      });

      if (markers.length > 0) {
        const group = L.featureGroup(markers);
        leafletMap.fitBounds(group.getBounds().pad(0.18));
      }
    }

    setTimeout(() => {
      leafletMap?.invalidateSize();
    }, 120);
  };

  resetBtn?.addEventListener('click', () => {
    if (!leafletMap || markers.length === 0) return;
    const group = L.featureGroup(markers);
    leafletMap.fitBounds(group.getBounds().pad(0.18));
  });

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.cityTab;
      tabBtns.forEach((b) => {
        const isSelected = b === btn;
        b.classList.toggle('active', isSelected);
        b.setAttribute('aria-selected', String(isSelected));
      });
      panes.forEach((p) => p.classList.toggle('active', p.dataset.cityPane === target));
      if (target === 'map') {
        ensureMapInitialized();
      }
    });
  });
}

/* ============================================================
   5. SECTION 4 — TIN TỨC (Feedback 3)
   ============================================================ */
function initNewsSection(articles) {
  const grid = document.getElementById('news-grid');
  const toggleBtn = document.getElementById('news-more-btn');
  if (!grid || articles.length === 0) return;

  grid.querySelectorAll('.news-read-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.news-card');
      const found = articles.find((a) => a.id === card?.dataset.newsId);
      if (found) {
        openDetailModal({
          tag: `${found.category || 'TIN TỨC'} • ${found.published_date || ''}`,
          title: found.title,
          meta: [`📅 Ngày đăng: ${found.day_badge}/${found.month_badge}`, `📍 LECO-LINK TP.HCM`],
          desc: found.content || found.excerpt,
          highlights: ['Tin tức nổi bật', 'Cẩm nang trải nghiệm'],
          image: found.image,
          fallbackImage: '/images/hero/hcmc-skyline.jpg'
        });
      }
    });
  });

  if (toggleBtn) {
    let expanded = false;
    toggleBtn.addEventListener('click', () => {
      expanded = !expanded;
      grid.querySelectorAll('.news-card[data-extra="1"]').forEach((card) => {
        card.classList.toggle('news-card--hidden', !expanded);
      });
      toggleBtn.innerHTML = expanded
        ? 'Thu gọn <i class="fa-solid fa-arrow-up" aria-hidden="true"></i>'
        : 'Xem thêm <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>';
    });
  }
}

/* ============================================================
   6. REVIEWS CAROUSEL
   ============================================================ */
function initReviewsCarousel(reviews) {
  const box = document.querySelector('.reviews-carousel');
  if (!box || reviews.length === 0) return;

  const textEl = box.querySelector('.review-text');
  const nameEl = box.querySelector('.review-name');
  const cityEl = box.querySelector('.review-city');
  const avatarEl = box.querySelector('.review-avatar');
  const starsEl = box.querySelector('.review-stars');
  const dotsWrap = box.querySelector('.review-dots');
  const prevBtn = box.querySelector('.review-prev');
  const nextBtn = box.querySelector('.review-next');

  let current = 0;

  if (dotsWrap) {
    dotsWrap.innerHTML = reviews.map((_, i) => `
      <button type="button" class="review-dot ${i === 0 ? 'active' : ''}" aria-label="Đánh giá ${i + 1}"></button>
    `).join('');
  }

  const render = (idx) => {
    const r = reviews[idx];
    if (!r) return;
    box.classList.add('fading');
    setTimeout(() => {
      if (textEl) textEl.textContent = r.text;
      if (nameEl) nameEl.textContent = r.name;
      if (cityEl) cityEl.textContent = r.city;
      if (avatarEl) {
        avatarEl.src = r.avatar || '/images/hero/hcmc-skyline.jpg';
        avatarEl.alt = r.name;
      }
      if (starsEl) {
        starsEl.innerHTML = Array.from({ length: r.stars || 5 }, () => '<i class="fa-solid fa-star"></i>').join('');
      }
      dotsWrap?.querySelectorAll('.review-dot').forEach((d, i) => d.classList.toggle('active', i === idx));
      box.classList.remove('fading');
    }, 180);
  };

  prevBtn?.addEventListener('click', () => {
    current = (current - 1 + reviews.length) % reviews.length;
    render(current);
  });

  nextBtn?.addEventListener('click', () => {
    current = (current + 1) % reviews.length;
    render(current);
  });

  dotsWrap?.querySelectorAll('.review-dot').forEach((dot, i) => {
    dot.addEventListener('click', () => {
      current = i;
      render(current);
    });
  });

  render(0);
}

/* ============================================================
   7. SEARCH BAR INTERACTION (Redirects to multi-page results)
   ============================================================ */
function initSearch() {
  const form = document.getElementById('hero-search-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const query = (document.getElementById('search-destination')?.value || '').trim();
    const type = document.getElementById('search-type')?.value || 'all';
    const duration = (document.getElementById('search-duration')?.value || '').trim();

    if (type === 'ocop') {
      window.location.href = `/ocop${query ? '?q=' + encodeURIComponent(query) : ''}`;
      return;
    }
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (duration) params.set('duration', duration);
    const qs = params.toString();
    window.location.href = `/dia-phuong${qs ? '?' + qs : ''}`;
  });
}

/* ============================================================
   8. DETAIL MODAL
   ============================================================ */
let modalBackdrop, modalCloseBtn;

function initModal() {
  modalBackdrop = document.getElementById('detail-modal');
  modalCloseBtn = document.getElementById('modal-close-btn');
  if (!modalBackdrop) return;

  const close = () => {
    modalBackdrop.classList.remove('open');
    document.body.classList.remove('no-scroll');
  };

  modalCloseBtn?.addEventListener('click', close);
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalBackdrop.classList.contains('open')) close();
  });
}

function openDetailModal(payload) {
  if (!modalBackdrop) return;
  const img = document.getElementById('modal-cover');
  const tag = document.getElementById('modal-tag');
  const title = document.getElementById('modal-title');
  const meta = document.getElementById('modal-meta');
  const desc = document.getElementById('modal-desc');
  const highlights = document.getElementById('modal-highlights');

  if (img) {
    img.src = payload.image || '/images/hero/hcmc-skyline.jpg';
    img.alt = payload.title || '';
    img.onerror = () => { if (payload.fallbackImage) img.src = payload.fallbackImage; };
  }
  if (tag) tag.textContent = payload.tag || '';
  if (title) title.textContent = payload.title || '';
  if (meta) meta.innerHTML = (payload.meta || []).map((m) => `<span>${m}</span>`).join('');
  if (desc) desc.textContent = payload.desc || '';
  if (highlights) {
    highlights.innerHTML = (payload.highlights || []).map((h) => `<span class="modal-chip">${h}</span>`).join('');
  }

  modalBackdrop.classList.add('open');
  document.body.classList.add('no-scroll');
}

/* ============================================================
   9. BILINGUAL SWITCHER (VN / EN)
   ============================================================ */
function initLangSwitcher(settings) {
  const pills = document.querySelectorAll('.lang-pill');
  if (pills.length === 0) return;

  const dict = {
    vi: {
      heroTitleStart: settings.hero_title_line1 || 'LECO-LINK:',
      heroTitleHighlight: settings.hero_title_highlight || 'LOCAL ECOSYSTEM LINK',
      heroDesc: settings.hero_desc || '',
      searchBtn: 'Tìm Kiếm',
      ocopTitle: 'Sản Phẩm OCOP Tiêu Biểu',
      ocopSub: 'Tinh hoa đặc sản địa phương đạt chuẩn 4–5 sao của Thành phố Hồ Chí Minh.',
      destTitle: 'Các Địa Phương Du Lịch',
      destSub: 'Khám phá bản sắc riêng của từng quận, huyện và thành phố Thủ Đức.',
      infoItem1Title: 'Giới Thiệu Hệ Sinh Thái LECO-LINK',
      infoItem2Title: 'Kết Nối Sản Phẩm OCOP 4–5 Sao',
      infoItem3Title: 'Bản Đồ & Hành Trình 22 Quận/Huyện',
      newsTitle: settings.news_title || 'Nhịp sống & Trải nghiệm',
      reviewsTitle: 'Cảm Nhận Du Khách',
      reviewsSub: 'Chia sẻ thực tế từ những du khách đã trải nghiệm Thành phố Hồ Chí Minh.'
    },
    en: {
      heroTitleStart: settings.hero_title_line1_en || 'LECO-LINK:',
      heroTitleHighlight: settings.hero_title_highlight_en || 'LOCAL ECOSYSTEM LINK',
      heroDesc: settings.hero_desc_en || '',
      searchBtn: 'Search',
      ocopTitle: 'Featured OCOP Products',
      ocopSub: 'Signature 4–5 star certified local specialties from Ho Chi Minh City.',
      destTitle: 'Tourism Localities',
      destSub: 'Explore the distinct charm of districts across Ho Chi Minh City & Thu Duc.',
      infoItem1Title: 'About LECO-LINK Ecosystem',
      infoItem2Title: '4–5 Star OCOP Showcase',
      infoItem3Title: '22 Districts & Interactive Map',
      newsTitle: 'City Pulse & Stories',
      reviewsTitle: 'Traveler Stories',
      reviewsSub: 'Real experiences shared by visitors exploring Ho Chi Minh City.'
    }
  };

  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const lang = pill.dataset.lang;
      const texts = dict[lang];
      if (!texts) return;

      pills.forEach((p) => p.classList.toggle('active', p.dataset.lang === lang));
      document.documentElement.lang = lang;

      document.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.dataset.i18n;
        if (texts[key]) el.textContent = texts[key];
      });
    });
  });
}

/* ============================================================
   10. SCROLL REVEAL & SCROLL SPY
   ============================================================ */
function initRevealAnimations() {
  const els = document.querySelectorAll('[data-reveal]');
  if (els.length === 0) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });

  els.forEach((el) => observer.observe(el));
}

function initScrollSpy() {
  const sections = document.querySelectorAll('section[id]');
  const hashLinks = Array.from(document.querySelectorAll('.navbar-nav .nav-link'))
    .filter((link) => (link.getAttribute('href') || '').startsWith('#'));
  if (sections.length === 0 || hashLinks.length === 0) return;

  const onScroll = () => {
    let activeId = 'hero';
    const nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
    if (nearBottom) {
      activeId = sections[sections.length - 1].id;
    } else {
      sections.forEach((sec) => {
        if (window.scrollY >= sec.offsetTop - 130) {
          activeId = sec.id;
        }
      });
    }
    hashLinks.forEach((link) => {
      link.classList.toggle('active', link.getAttribute('href') === `#${activeId}`);
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
}
