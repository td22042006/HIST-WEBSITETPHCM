/**
 * main.js — Controller chính cho Frontend Du Lịch & OCOP TP.HCM
 */

'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const data = window.HCMC_DATA || {};

  renderOcopGrid(data.ocopProducts || []);
  renderDestinations(data.localities || []);
  initNavbar();
  initHamburgerMenu();
  initDestinationsCarousel();
  initCityVisualTabs(data.mapPins || []);
  initReviewsCarousel(data.reviews || []);
  initSearch(data);
  initLangSwitcher(data.i18n || {});
  initModal();
  initRevealAnimations();
  initScrollSpy();
});

/* ============================================================
   1. RENDER OCOP & LOCALITIES FROM DATA
   ============================================================ */
function renderOcopGrid(items) {
  const grid = document.getElementById('ocop-grid');
  if (!grid || items.length === 0) return;

  grid.innerHTML = items.map((item) => `
    <li class="ocop-item" tabindex="0" role="button" data-ocop-id="${item.id}" aria-label="Xem chi tiết ${item.name}">
      <div class="ocop-img-wrap">
        <img src="${item.image}" alt="${item.name}" loading="lazy"
             onerror="this.onerror=null;this.src='${item.fallbackImage}';" />
        <span class="ocop-badge">${item.badge}</span>
      </div>
      <span class="ocop-label">${item.name}</span>
      <span class="ocop-origin">${item.origin}</span>
    </li>
  `).join('');

  grid.querySelectorAll('.ocop-item').forEach((el) => {
    const open = () => {
      const found = items.find((i) => i.id === el.dataset.ocopId);
      if (found) openDetailModal({
        tag: `${found.badge} • ${found.origin}`,
        title: found.name,
        meta: [`⭐ Đánh giá: ${found.stars}/5 sao`, `📍 Xuất xứ: ${found.origin}`],
        desc: found.description,
        highlights: found.highlights,
        image: found.image,
        fallbackImage: found.fallbackImage
      });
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

function renderDestinations(items) {
  const track = document.getElementById('dest-carousel');
  if (!track || items.length === 0) return;

  track.innerHTML = items.map((item) => `
    <article class="dest-card" data-dest-id="${item.id}">
      <div class="dest-card-img">
        <img src="${item.image}" alt="${item.name}" loading="lazy"
             onerror="this.onerror=null;this.src='${item.fallbackImage || item.image}';" />
        <span class="dest-badge">${item.category}</span>
        <span class="dest-pin-circle" aria-hidden="true"><i class="fa-solid fa-location-dot"></i></span>
      </div>
      <div class="dest-info">
        <h3 class="dest-name">${item.name}</h3>
        <p class="dest-meta">${item.duration}</p>
        <div class="dest-footer">
          <span class="dest-highlight">${item.area}</span>
          <button type="button" class="btn btn-soft dest-detail-btn">Xem chi tiết</button>
        </div>
      </div>
    </article>
  `).join('');

  track.querySelectorAll('.dest-card').forEach((card) => {
    card.addEventListener('click', () => {
      const found = items.find((i) => i.id === card.dataset.destId);
      if (found) openDetailModal({
        tag: `${found.category} • ${found.area}`,
        title: found.name,
        meta: [`⏱️ ${found.duration}`, `✨ ${found.highlightLabel}`],
        desc: found.description,
        highlights: found.spots,
        image: found.image,
        fallbackImage: found.fallbackImage
      });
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

  mobileMenu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeMenu);
  });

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

  // Touch swipe
  let startX = 0;
  track.addEventListener('touchstart', (e) => { startX = e.changedTouches[0].clientX; }, { passive: true });
  track.addEventListener('touchend', (e) => {
    const diff = startX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 45) goTo(diff > 0 ? current + 1 : current - 1);
  }, { passive: true });

  const startAuto = () => {
    clearInterval(timer);
    timer = setInterval(() => goTo(current + 1), 4500);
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
   4. SECTION 3 — CITY PHOTO / INTERACTIVE MAP TOGGLE
   ============================================================ */
function initCityVisualTabs(pins) {
  const tabBtns = document.querySelectorAll('[data-city-tab]');
  const panes = document.querySelectorAll('[data-city-pane]');
  const pinEls = document.querySelectorAll('.map-pin');
  const titleEl = document.getElementById('map-pin-title');
  const tagEl = document.getElementById('map-pin-tag');
  const descEl = document.getElementById('map-pin-desc');

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.cityTab;
      tabBtns.forEach((b) => {
        const isSelected = b === btn;
        b.classList.toggle('active', isSelected);
        b.setAttribute('aria-selected', String(isSelected));
      });
      panes.forEach((p) => p.classList.toggle('active', p.dataset.cityPane === target));
    });
  });

  pinEls.forEach((pinEl) => {
    pinEl.addEventListener('click', () => {
      const pinData = pins.find((p) => p.id === pinEl.dataset.pinId);
      if (!pinData) return;
      pinEls.forEach((p) => p.classList.remove('active'));
      pinEl.classList.add('active');
      if (titleEl) titleEl.textContent = pinData.name;
      if (tagEl) tagEl.textContent = pinData.tag;
      if (descEl) descEl.textContent = pinData.desc;
    });
  });
}

/* ============================================================
   5. REVIEWS CAROUSEL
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
        avatarEl.src = r.avatar;
        avatarEl.alt = r.name;
      }
      if (starsEl) {
        starsEl.innerHTML = Array.from({ length: r.stars }, () => '<i class="fa-solid fa-star"></i>').join('');
      }
      dotsWrap?.querySelectorAll('.review-dot').forEach((d, i) => d.classList.toggle('active', i === idx));
      box.classList.remove('fading');
    }, 200);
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
   6. SEARCH BAR INTERACTION
   ============================================================ */
function initSearch(data) {
  const form = document.getElementById('hero-search-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const query = (document.getElementById('search-destination')?.value || '').trim().toLowerCase();
    const type = document.getElementById('search-type')?.value || 'all';
    const fieldWrap = document.getElementById('search-destination')?.closest('.search-field');

    const allLocalities = data.localities || [];
    const allOcop = data.ocopProducts || [];

    if (!query && type === 'all') {
      fieldWrap?.classList.add('has-error');
      setTimeout(() => fieldWrap?.classList.remove('has-error'), 1200);
      document.getElementById('diem-den')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    if (type === 'ocop') {
      const match = allOcop.find((o) => o.name.toLowerCase().includes(query) || o.origin.toLowerCase().includes(query)) || allOcop[0];
      if (match) {
        openDetailModal({
          tag: `${match.badge} • ${match.origin}`,
          title: match.name,
          meta: [`⭐ ${match.stars}/5 sao`, `📍 ${match.origin}`],
          desc: match.description,
          highlights: match.highlights,
          image: match.image,
          fallbackImage: match.fallbackImage
        });
      }
      return;
    }

    const matchLoc = allLocalities.find((l) =>
      l.name.toLowerCase().includes(query) ||
      l.area.toLowerCase().includes(query) ||
      l.description.toLowerCase().includes(query)
    ) || allLocalities[0];

    if (matchLoc) {
      openDetailModal({
        tag: `${matchLoc.category} • ${matchLoc.area}`,
        title: matchLoc.name,
        meta: [`⏱️ ${matchLoc.duration}`, `✨ ${matchLoc.highlightLabel}`],
        desc: matchLoc.description,
        highlights: matchLoc.spots,
        image: matchLoc.image,
        fallbackImage: matchLoc.fallbackImage
      });
    }
  });
}

/* ============================================================
   7. DETAIL MODAL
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
    img.src = payload.image;
    img.alt = payload.title;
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
   8. BILINGUAL SWITCHER (VN / EN)
   ============================================================ */
function initLangSwitcher(dict) {
  const pills = document.querySelectorAll('.lang-pill');
  if (pills.length === 0) return;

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
   9. SCROLL REVEAL & SCROLL SPY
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
  }, { threshold: 0.12 });

  els.forEach((el) => observer.observe(el));
}

function initScrollSpy() {
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.navbar-nav .nav-link');
  if (sections.length === 0 || navLinks.length === 0) return;

  const onScroll = () => {
    let activeId = 'hero';
    const nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
    if (nearBottom) {
      activeId = sections[sections.length - 1].id;
    } else {
      sections.forEach((sec) => {
        if (window.scrollY >= sec.offsetTop - 150) {
          activeId = sec.id;
        }
      });
    }
    navLinks.forEach((link) => {
      link.classList.toggle('active', link.getAttribute('href') === `#${activeId}`);
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
}
