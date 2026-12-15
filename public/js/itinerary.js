/**
 * LECO-LINK AI Journey Planner Client Engine (/hanh-trinh)
 * Handles prompt submission, AI thinking animation, verified timeline rendering,
 * interactive Leaflet route map with live conversational refinement, OCOP selection,
 * real-time VND budget calculation, and SQLite saved itinerary management.
 */
(function () {
  'use strict';

  const form = document.getElementById('ai-planner-form');
  const promptInput = document.getElementById('ai-prompt-input');
  const submitBtn = document.getElementById('ai-submit-btn');
  const prefsToggle = document.getElementById('ai-prefs-toggle');
  const prefsPopover = document.getElementById('ai-prefs-popover');
  const prefDays = document.getElementById('pref-days');
  const prefPeople = document.getElementById('pref-people');
  const prefBudget = document.getElementById('pref-budget');
  const activePrefsTags = document.getElementById('ai-active-prefs-tags');

  const thinkingBand = document.getElementById('ai-thinking-band');
  const thinkingSteps = document.getElementById('ai-thinking-steps');
  const resultsRoot = document.getElementById('ai-results-root');

  const resTitle = document.getElementById('res-title');
  const resMetaPills = document.getElementById('res-meta-pills');
  const resAiInsight = document.getElementById('res-ai-insight');
  const resSpotlight = document.getElementById('res-spotlight');
  const resSpotlightImg = document.getElementById('res-spotlight-img');
  const resSpotlightArea = document.getElementById('res-spotlight-area');
  const resSpotlightName = document.getElementById('res-spotlight-name');
  const resSpotlightMsg = document.getElementById('res-spotlight-msg');

  const resDayTabs = document.getElementById('res-day-tabs');
  const resStopsList = document.getElementById('res-stops-list');
  const resMapCaption = document.getElementById('res-map-caption');
  const btnMapFit = document.getElementById('btn-map-fit');
  const refineForm = document.getElementById('ai-refine-form');
  const refineInput = document.getElementById('ai-refine-input');

  const resOcopGrid = document.getElementById('res-ocop-grid');
  const budgetSlider = document.getElementById('live-budget-slider');
  const budgetTargetLabel = document.getElementById('res-budget-target-label');
  const budgetTotalEl = document.getElementById('res-budget-total');
  const budgetPerPersonEl = document.getElementById('res-budget-per-person');
  const budgetStatusEl = document.getElementById('res-budget-status');
  const budgetFillEl = document.getElementById('res-budget-fill');
  const budgetPctEl = document.getElementById('res-budget-pct');
  const budgetBreakdownEl = document.getElementById('res-budget-breakdown');

  const btnSaveTrip = document.getElementById('btn-save-trip');
  const btnCopyTrip = document.getElementById('btn-copy-trip');
  const btnPrintTrip = document.getElementById('btn-print-trip');
  const savedGrid = document.getElementById('ai-saved-grid');
  const toastEl = document.getElementById('ai-toast');

  if (!form || !promptInput) return;

  let currentMode = 'tours-ocop';
  let currentPlan = null;
  let activeDayFilter = 'all';
  let routeMap = null;
  let routeLayerGroup = null;
  let routeMarkersById = new Map();
  let savedTripsMap = new Map();
  let toastTimer = null;

  // Bootstrap initial saved trips & URL config
  try {
    const savedBootstrap = JSON.parse(document.getElementById('ai-saved-bootstrap')?.textContent || '[]');
    savedBootstrap.forEach((t) => savedTripsMap.set(t.id, t));
  } catch (_) {}

  let initConfig = { initialPrompt: '', initialMode: 'tours-ocop' };
  try {
    initConfig = JSON.parse(document.getElementById('ai-init-config')?.textContent || '{}');
    if (initConfig.initialMode) currentMode = initConfig.initialMode;
  } catch (_) {}

  function fmtVnd(amount) {
    return `${Math.round(Number(amount) || 0).toLocaleString('vi-VN')}đ`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2800);
  }

  function updatePrefBadges() {
    if (!activePrefsTags) return;
    const chips = [];
    if (prefDays && prefDays.value) {
      const label = prefDays.value === '0.5' ? 'Nửa ngày' : `${prefDays.value} ngày`;
      chips.push(`<span class="ai-pref-badge"><i class="fa-regular fa-clock"></i> ${label}</span>`);
    }
    if (prefPeople && prefPeople.value) {
      chips.push(`<span class="ai-pref-badge"><i class="fa-solid fa-user-group"></i> ${prefPeople.value} người</span>`);
    }
    if (prefBudget && prefBudget.value) {
      chips.push(`<span class="ai-pref-badge"><i class="fa-solid fa-wallet"></i> ${fmtVnd(prefBudget.value)}</span>`);
    }
    activePrefsTags.innerHTML = chips.join('');
  }

  // Mode pills
  document.querySelectorAll('.ai-mode-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.ai-mode-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentMode = btn.dataset.mode || 'tours-ocop';
    });
  });

  // + Toggle preferences popover
  if (prefsToggle && prefsPopover) {
    prefsToggle.addEventListener('click', () => {
      const open = prefsPopover.hidden;
      prefsPopover.hidden = !open;
      prefsToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    [prefDays, prefPeople, prefBudget].forEach((el) => {
      if (el) el.addEventListener('change', updatePrefBadges);
    });
  }

  // Sample prompt quick-clicks
  document.querySelectorAll('.ai-sample-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const text = chip.dataset.sample || '';
      promptInput.value = text;
      promptInput.focus();
      runGenerate(text);
    });
  });

  // Enter submits, Shift+Enter adds newline
  promptInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      form.requestSubmit();
    }
  });

  // Animated AI thinking progression
  function animateThinking(promise) {
    thinkingBand.hidden = false;
    const items = thinkingSteps ? Array.from(thinkingSteps.querySelectorAll('li')) : [];
    const setStep = (idx) => {
      items.forEach((li, i) => {
        li.classList.remove('is-active', 'is-done');
        const ic = li.querySelector('i');
        if (i < idx) {
          li.classList.add('is-done');
          if (ic) ic.className = 'fa-solid fa-circle-check';
        } else if (i === idx) {
          li.classList.add('is-active');
          if (ic) ic.className = 'fa-solid fa-circle-notch fa-spin';
        } else {
          if (ic) ic.className = 'fa-regular fa-circle';
        }
      });
    };

    setStep(0);
    thinkingBand.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    const t1 = setTimeout(() => setStep(1), 240);
    const t2 = setTimeout(() => setStep(2), 520);

    return Promise.all([
      promise,
      new Promise((resolve) => setTimeout(resolve, 760))
    ]).then(([res]) => {
      clearTimeout(t1);
      clearTimeout(t2);
      setStep(3);
      setTimeout(() => {
        thinkingBand.hidden = true;
      }, 140);
      return res;
    }).catch((err) => {
      clearTimeout(t1);
      clearTimeout(t2);
      thinkingBand.hidden = true;
      throw err;
    });
  }

  async function runGenerate(customPrompt) {
    const text = (customPrompt !== undefined ? customPrompt : promptInput.value).trim();
    if (!text) {
      showToast('Bạn hãy nhập điểm đến hoặc mong muốn chuyến đi trước nhé!');
      promptInput.focus();
      return;
    }

    submitBtn.disabled = true;
    try {
      const payload = {
        prompt: text,
        mode: currentMode,
        days: prefDays && prefDays.value ? Number(prefDays.value) : undefined,
        people: prefPeople && prefPeople.value ? Number(prefPeople.value) : undefined,
        budget: prefBudget && prefBudget.value ? Number(prefBudget.value) : undefined
      };

      const data = await animateThinking(
        fetch('/api/itinerary/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }).then((r) => r.json())
      );

      if (!data.ok || !data.plan) {
        showToast(data.message || 'Không thể tạo hành trình lúc này.');
        return;
      }

      currentPlan = data.plan;
      activeDayFilter = 'all';
      renderPlan(currentPlan);
      resultsRoot.hidden = false;
      setTimeout(() => {
        if (routeMap) routeMap.invalidateSize();
        fitRouteBounds();
        resultsRoot.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } catch (err) {
      console.error(err);
      showToast('Kết nối tạm gián đoạn. Vui lòng thử lại!');
    } finally {
      submitBtn.disabled = false;
    }
  }

  async function runRefine(instruction) {
    if (!currentPlan || !instruction.trim()) return;
    const refineBtn = document.getElementById('ai-refine-btn');
    if (refineBtn) refineBtn.disabled = true;
    try {
      const res = await fetch('/api/itinerary/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          previousPrompt: currentPlan.prompt,
          instruction: instruction.trim(),
          mode: currentMode,
          days: currentPlan.days,
          people: currentPlan.people,
          budget: currentPlan.budget?.target
        })
      }).then((r) => r.json());

      if (!res.ok || !res.plan) {
        showToast(res.message || 'Không thể điều chỉnh hành trình.');
        return;
      }

      currentPlan = res.plan;
      activeDayFilter = 'all';
      if (refineInput) refineInput.value = '';
      renderPlan(currentPlan);
      showToast('Đã cập nhật lộ trình mới theo yêu cầu của bạn!');
      setTimeout(() => {
        if (routeMap) routeMap.invalidateSize();
        fitRouteBounds();
      }, 100);
    } catch (err) {
      console.error(err);
      showToast('Không thể cập nhật lộ trình lúc này.');
    } finally {
      if (refineBtn) refineBtn.disabled = false;
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    runGenerate();
  });

  if (refineForm) {
    refineForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (refineInput && refineInput.value.trim()) {
        runRefine(refineInput.value);
      }
    });
  }

  document.querySelectorAll('.ai-refine-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const instr = chip.dataset.refine || '';
      if (instr) runRefine(instr);
    });
  });

  // Render entire plan
  function renderPlan(plan) {
    if (!plan) return;
    resTitle.textContent = plan.title || 'Hành trình TP.HCM';
    resAiInsight.textContent = plan.aiInsight || '';

    const allStops = (plan.daysPlan || []).flatMap((d) => d.stops || []);
    resMetaPills.innerHTML = `
      <span class="ai-meta-pill"><i class="fa-regular fa-clock"></i> ${escapeHtml(plan.dayLabel || '1 ngày')}</span>
      <span class="ai-meta-pill"><i class="fa-solid fa-user-group"></i> ${plan.people || 2} người</span>
      <span class="ai-meta-pill"><i class="fa-solid fa-location-dot"></i> ${escapeHtml(plan.localitiesLabel || 'TP.HCM')}</span>
      <span class="ai-meta-pill"><i class="fa-solid fa-shield-halved"></i> ${allStops.length} điểm kiểm duyệt</span>
      <span class="ai-meta-pill"><i class="fa-regular fa-calendar"></i> ${escapeHtml(plan.dateLabel || 'Linh hoạt')}</span>
    `;

    // Spotlight stop card
    if (plan.spotlight && resSpotlight) {
      resSpotlight.hidden = false;
      resSpotlightImg.src = plan.spotlight.image || '/images/hero/hcmc-skyline.jpg';
      resSpotlightImg.alt = plan.spotlight.stopName || '';
      resSpotlightImg.onerror = function () { this.src = '/images/hero/hcmc-skyline.jpg'; };
      resSpotlightArea.textContent = `Điểm nhấn • ${plan.spotlight.areaBadge || 'TP.HCM'}`;
      resSpotlightName.textContent = plan.spotlight.stopName || '';
      resSpotlightMsg.textContent = plan.spotlight.message || '';
    } else if (resSpotlight) {
      resSpotlight.hidden = true;
    }

    // Sync target budget slider
    if (budgetSlider && plan.budget) {
      const tgt = Math.min(6000000, Math.max(300000, Math.round(plan.budget.target / 100000) * 100000));
      budgetSlider.value = String(tgt);
      plan.budget.target = tgt;
    }

    renderDayTabs(plan);
    renderStopsList(plan);
    renderOcopGrid(plan);
    recalcAndRenderBudget(plan);
    renderRouteMap(plan);
  }

  function renderDayTabs(plan) {
    const days = plan.daysPlan || [];
    if (days.length <= 1) {
      resDayTabs.innerHTML = `<button type="button" class="ai-day-tab active" data-day="all">Ngày 1 (${days[0]?.stops?.length || 0} điểm)</button>`;
      return;
    }
    const btns = [`<button type="button" class="ai-day-tab ${activeDayFilter === 'all' ? 'active' : ''}" data-day="all">Tất cả</button>`];
    days.forEach((d) => {
      btns.push(`<button type="button" class="ai-day-tab ${String(activeDayFilter) === String(d.day) ? 'active' : ''}" data-day="${d.day}">Ngày ${d.day}</button>`);
    });
    resDayTabs.innerHTML = btns.join('');
    resDayTabs.querySelectorAll('.ai-day-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeDayFilter = btn.dataset.day || 'all';
        renderDayTabs(currentPlan);
        renderStopsList(currentPlan);
        renderRouteMap(currentPlan);
      });
    });
  }

  function renderStopsList(plan) {
    const days = (plan.daysPlan || []).filter((d) => activeDayFilter === 'all' || String(d.day) === String(activeDayFilter));
    const html = [];

    days.forEach((d) => {
      html.push(`
        <div class="ai-day-group-head">
          <span class="ai-day-pill">NGÀY ${d.day}</span>
          <span class="ai-day-theme">${escapeHtml(d.theme)}</span>
        </div>
      `);

      (d.stops || []).forEach((stop) => {
        const checked = stop.selected !== false;
        const extAttr = stop.isExternal ? 'target="_blank" rel="noopener noreferrer"' : '';
        const estCostText = stop.ticketCost > 0
          ? `Vé ~${fmtVnd(stop.ticketCost)}/người`
          : 'Vào cổng miễn phí';

        html.push(`
          <article class="ai-stop-card ${checked ? '' : 'is-unchecked'}" data-stop-id="${escapeHtml(stop.id)}">
            <div class="ai-stop-media">
              <img src="${escapeHtml(stop.image)}" alt="${escapeHtml(stop.name)}" loading="lazy"
                   onerror="this.onerror=null;this.src='${escapeHtml(stop.fallbackImage || '/images/hero/hcmc-skyline.jpg')}';" />
              <span class="ai-stop-num">${stop.order}</span>
              <span class="ai-stop-time-chip"><i class="fa-regular fa-clock"></i> ${escapeHtml(stop.time)}</span>
            </div>
            <div class="ai-stop-body">
              <div class="ai-stop-top-row">
                <span class="ai-stop-area"><i class="fa-solid fa-location-dot"></i> ${escapeHtml(stop.areaBadge)} · ${escapeHtml(stop.category)}</span>
                <label class="ai-stop-toggle-label" onclick="event.stopPropagation()">
                  <input type="checkbox" data-toggle-stop="${escapeHtml(stop.id)}" ${checked ? 'checked' : ''} />
                  <span>Đi điểm này</span>
                </label>
              </div>
              <h4 class="ai-stop-title">${escapeHtml(stop.name)}</h4>
              <p class="ai-stop-desc">${escapeHtml(stop.description)}</p>
              <div class="ai-stop-ai-note">
                <strong>✳ AI gợi ý:</strong> ${escapeHtml(stop.aiReason)}
              </div>
              <div class="ai-stop-footer">
                <span class="ai-stop-cost">
                  <span><i class="fa-solid fa-ticket"></i> ${estCostText}</span>
                  <strong>~${fmtVnd(stop.estPerPerson)}/người</strong>
                </span>
                <a href="${escapeHtml(stop.detailUrl || '/dia-phuong')}" ${extAttr} class="ai-stop-detail-link" onclick="event.stopPropagation()">
                  Xem chi tiết <i class="fa-solid ${stop.isExternal ? 'fa-arrow-up-right-from-square' : 'fa-arrow-right'}"></i>
                </a>
              </div>
            </div>
          </article>
        `);
      });
    });

    resStopsList.innerHTML = html.join('');

    // Wire click-to-focus on map
    resStopsList.querySelectorAll('.ai-stop-card').forEach((card) => {
      card.addEventListener('click', () => {
        const sid = card.dataset.stopId;
        resStopsList.querySelectorAll('.ai-stop-card').forEach((c) => c.classList.remove('is-focused'));
        card.classList.add('is-focused');
        const marker = routeMarkersById.get(sid);
        if (marker && routeMap) {
          routeMap.setView(marker.getLatLng(), 13, { animate: true });
          marker.openPopup();
        }
      });
    });

    // Wire stop checkbox toggles
    resStopsList.querySelectorAll('[data-toggle-stop]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const sid = cb.dataset.toggleStop;
        (currentPlan.daysPlan || []).forEach((d) => {
          (d.stops || []).forEach((s) => {
            if (s.id === sid) s.selected = cb.checked;
          });
        });
        const card = cb.closest('.ai-stop-card');
        if (card) card.classList.toggle('is-unchecked', !cb.checked);
        recalcAndRenderBudget(currentPlan);
        renderRouteMap(currentPlan);
      });
    });
  }

  function renderOcopGrid(plan) {
    const items = plan.ocopRecommendations || [];
    resOcopGrid.innerHTML = items.map((item) => {
      const picked = item.selected !== false;
      return `
        <article class="ai-ocop-card ${picked ? 'is-picked' : ''}" data-ocop-id="${escapeHtml(item.id)}">
          <a href="${escapeHtml(item.detailUrl || '/ocop')}" class="ai-ocop-img-wrap">
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy"
                 onerror="this.onerror=null;this.src='${escapeHtml(item.fallbackImage || '/images/hero/hcmc-skyline.jpg')}';" />
            <span class="ai-ocop-star"><i class="fa-solid fa-star" style="color:#f0a500;"></i> ${escapeHtml(item.badge)}</span>
          </a>
          <span class="ai-ocop-origin"><i class="fa-solid fa-location-dot"></i> ${escapeHtml(item.origin)}</span>
          <h4><a href="${escapeHtml(item.detailUrl || '/ocop')}">${escapeHtml(item.name)}</a></h4>
          <div class="ai-ocop-price-row">
            <div>
              <strong>${fmtVnd(item.estimatedPrice)}</strong>
              <small>${escapeHtml(item.unit)}</small>
            </div>
            <button type="button" class="ai-ocop-pick-btn" data-toggle-ocop="${escapeHtml(item.id)}">
              ${picked ? '<i class="fa-solid fa-check"></i> Đã chọn' : '<i class="fa-solid fa-plus"></i> Thêm'}
            </button>
          </div>
        </article>
      `;
    }).join('');

    resOcopGrid.querySelectorAll('[data-toggle-ocop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const oid = btn.dataset.toggleOcop;
        const item = (currentPlan.ocopRecommendations || []).find((o) => o.id === oid);
        if (!item) return;
        item.selected = !item.selected;
        renderOcopGrid(currentPlan);
        recalcAndRenderBudget(currentPlan);
      });
    });
  }

  function recalcAndRenderBudget(plan) {
    if (!plan) return;
    const people = Math.max(1, Number(plan.people) || 2);
    const activeStops = (plan.daysPlan || []).flatMap((d) => d.stops || []).filter((s) => s.selected !== false);
    const activeOcop = (plan.ocopRecommendations || []).filter((o) => o.selected !== false);

    const tickets = activeStops.reduce((sum, s) => sum + (Number(s.ticketCost) || 0) * people, 0);
    const food = activeStops.reduce((sum, s) => sum + (Number(s.foodDrinkCost) || 0) * people, 0);
    const transport = activeStops.length > 0 ? (plan.budget?.breakdown?.transport || 180000) : 0;
    const ocop = activeOcop.reduce((sum, o) => sum + (Number(o.estimatedPrice) || 0), 0);
    const total = tickets + food + transport + ocop;
    const target = Number(plan.budget?.target) || 1500000;
    const perPerson = Math.round(total / people);
    const within = total <= target;
    const diff = Math.abs(target - total);
    const pct = Math.min(100, Math.round((total / Math.max(1, target)) * 100));

    plan.budget = {
      target,
      estimated: total,
      perPerson,
      withinBudget: within,
      breakdown: { transport, tickets, food, ocop }
    };

    budgetTargetLabel.textContent = fmtVnd(target);
    budgetTotalEl.textContent = fmtVnd(total);
    budgetPerPersonEl.textContent = `~ ${fmtVnd(perPerson)} / người (${people} du khách)`;

    budgetStatusEl.className = `ai-budget-status ${within ? 'is-good' : 'is-over'}`;
    budgetStatusEl.innerHTML = within
      ? `<i class="fa-solid fa-circle-check"></i> Trong ngân sách • Tiết kiệm ${fmtVnd(diff)}`
      : `<i class="fa-solid fa-triangle-exclamation"></i> Vượt ngân sách ${fmtVnd(diff)}`;

    budgetFillEl.style.width = `${pct}%`;
    budgetFillEl.classList.toggle('is-over', !within);
    budgetPctEl.textContent = `${Math.round((total / Math.max(1, target)) * 100)}% ngân sách mục tiêu`;

    budgetBreakdownEl.innerHTML = `
      <div class="ai-budget-row">
        <div class="ai-budget-icon"><i class="fa-solid fa-car-side"></i></div>
        <div><span>Di chuyển tuyến đường</span><strong>${fmtVnd(transport)}</strong></div>
      </div>
      <div class="ai-budget-row">
        <div class="ai-budget-icon"><i class="fa-solid fa-ticket"></i></div>
        <div><span>Vé tham quan &amp; Workshop</span><strong>${fmtVnd(tickets)}</strong></div>
      </div>
      <div class="ai-budget-row">
        <div class="ai-budget-icon"><i class="fa-solid fa-utensils"></i></div>
        <div><span>Ẩm thực &amp; Nước giải khát</span><strong>${fmtVnd(food)}</strong></div>
      </div>
      <div class="ai-budget-row">
        <div class="ai-budget-icon"><i class="fa-solid fa-award"></i></div>
        <div><span>Đặc sản OCOP mang về (${activeOcop.length})</span><strong>${fmtVnd(ocop)}</strong></div>
      </div>
    `;
  }

  if (budgetSlider) {
    budgetSlider.addEventListener('input', () => {
      if (!currentPlan) return;
      currentPlan.budget.target = Number(budgetSlider.value);
      recalcAndRenderBudget(currentPlan);
    });
  }

  // Interactive Leaflet Route Map
  function ensureMap() {
    if (routeMap || typeof L === 'undefined') return;
    const mapEl = document.getElementById('ai-route-map');
    if (!mapEl) return;

    routeMap = L.map(mapEl, { scrollWheelZoom: false }).setView([10.7769, 106.7009], 11);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19
    }).addTo(routeMap);
    routeLayerGroup = L.layerGroup().addTo(routeMap);
  }

  function fitRouteBounds() {
    if (!routeMap || !routeLayerGroup) return;
    const latLngs = [];
    routeMarkersById.forEach((m) => latLngs.push(m.getLatLng()));
    if (latLngs.length === 1) {
      routeMap.setView(latLngs[0], 13);
    } else if (latLngs.length > 1) {
      routeMap.fitBounds(L.latLngBounds(latLngs), { padding: [38, 38], maxZoom: 14 });
    }
  }

  function renderRouteMap(plan) {
    ensureMap();
    if (!routeMap || !routeLayerGroup) return;

    routeLayerGroup.clearLayers();
    routeMarkersById.clear();

    const visibleDays = (plan.daysPlan || []).filter((d) => activeDayFilter === 'all' || String(d.day) === String(activeDayFilter));
    const stops = visibleDays.flatMap((d) => d.stops || []).filter((s) => s.selected !== false);

    if (resMapCaption) {
      resMapCaption.textContent = `Đã định vị ${stops.length} điểm đến kiểm duyệt chính thống trên bản đồ TP.HCM`;
    }

    const latLngs = [];
    stops.forEach((s) => {
      const lat = Number(s.lat);
      const lng = Number(s.lng);
      if (!lat || !lng) return;
      latLngs.push([lat, lng]);

      const icon = L.divIcon({
        className: 'ai-route-pin-wrap',
        html: `<div class="ai-route-pin">${s.order}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        popupAnchor: [0, -16]
      });

      const marker = L.marker([lat, lng], { icon }).addTo(routeLayerGroup);
      marker.bindPopup(`
        <div style="font-family:'Archivo',sans-serif;min-width:210px;max-width:240px;">
          <div style="font-size:11px;font-weight:600;color:#15803d;margin-bottom:3px;">✓ Kiểm duyệt địa phương · ${escapeHtml(s.time)}</div>
          <strong style="font-size:13.5px;color:#0f172a;display:block;margin-bottom:3px;">#${s.order} ${escapeHtml(s.name)}</strong>
          <div style="font-size:11.5px;color:#475569;margin-bottom:6px;">${escapeHtml(s.areaBadge)} · ${escapeHtml(s.category)}</div>
          <a href="${escapeHtml(s.detailUrl || '/dia-phuong')}" ${s.isExternal ? 'target="_blank" rel="noopener"' : ''} style="color:#922724;font-weight:700;font-size:12px;">Xem chi tiết →</a>
        </div>
      `);
      routeMarkersById.set(s.id, marker);
    });

    if (latLngs.length >= 2) {
      L.polyline(latLngs, {
        color: '#922724',
        weight: 3.5,
        opacity: 0.82,
        dashArray: '8 8'
      }).addTo(routeLayerGroup);
    }

    fitRouteBounds();
  }

  if (btnMapFit) {
    btnMapFit.addEventListener('click', fitRouteBounds);
  }

  // Save Trip to SQLite
  if (btnSaveTrip) {
    btnSaveTrip.addEventListener('click', async () => {
      if (!currentPlan) return;
      btnSaveTrip.disabled = true;
      try {
        const res = await fetch('/api/itinerary/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ plan: currentPlan })
        }).then((r) => r.json());

        if (!res.ok || !res.saved) {
          showToast(res.message || 'Không thể lưu hành trình.');
          return;
        }
        savedTripsMap.set(res.saved.id, res.saved);
        prependSavedCard(res.saved);
        showToast('Đã lưu hành trình vào Hộ chiếu của bạn!');
      } catch (err) {
        console.error(err);
        showToast('Không thể lưu hành trình lúc này.');
      } finally {
        btnSaveTrip.disabled = false;
      }
    });
  }

  function prependSavedCard(trip) {
    const empty = document.getElementById('ai-saved-empty');
    if (empty) empty.remove();
    const card = document.createElement('article');
    card.className = 'ai-saved-card';
    card.dataset.savedId = trip.id;
    const dayTxt = trip.days < 1 ? 'Nửa ngày' : `${trip.days} ngày`;
    card.innerHTML = `
      <div class="ai-saved-meta">
        <span><i class="fa-regular fa-clock"></i> ${escapeHtml(dayTxt)}</span>
        <span><i class="fa-solid fa-user-group"></i> ${trip.people} người</span>
        <span class="ai-saved-price">${fmtVnd(trip.budget_estimated)}</span>
      </div>
      <h3>${escapeHtml(trip.title)}</h3>
      <p>${escapeHtml(trip.prompt)}</p>
      <div class="ai-saved-actions">
        <button type="button" class="ai-saved-open-btn" data-open-saved="${escapeHtml(trip.id)}">
          <i class="fa-solid fa-route"></i> Mở lại lộ trình
        </button>
        <button type="button" class="ai-saved-del-btn" data-del-saved="${escapeHtml(trip.id)}" aria-label="Xóa hành trình này">
          <i class="fa-regular fa-trash-can"></i>
        </button>
      </div>
    `;
    savedGrid.prepend(card);
    bindSavedCardEvents(card);
  }

  function bindSavedCardEvents(scope) {
    scope.querySelectorAll('[data-open-saved]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.openSaved;
        const trip = savedTripsMap.get(id);
        if (!trip || !trip.plan) return;
        currentPlan = trip.plan;
        activeDayFilter = 'all';
        promptInput.value = trip.prompt || '';
        renderPlan(currentPlan);
        resultsRoot.hidden = false;
        setTimeout(() => {
          if (routeMap) routeMap.invalidateSize();
          fitRouteBounds();
          resultsRoot.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
        showToast('Đã mở lại hành trình đã lưu!');
      });
    });

    scope.querySelectorAll('[data-del-saved]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.delSaved;
        try {
          await fetch(`/api/itinerary/${encodeURIComponent(id)}`, { method: 'DELETE' });
          savedTripsMap.delete(id);
          const card = savedGrid.querySelector(`[data-saved-id="${CSS.escape(id)}"]`);
          if (card) card.remove();
          showToast('Đã xóa hành trình khỏi danh sách.');
        } catch (_) {
          showToast('Không thể xóa lúc này.');
        }
      });
    });
  }

  if (savedGrid) bindSavedCardEvents(savedGrid);

  // Copy Itinerary Text
  if (btnCopyTrip) {
    btnCopyTrip.addEventListener('click', async () => {
      if (!currentPlan) return;
      const lines = [
        `✳ ${currentPlan.title}`,
        `Du khách: ${currentPlan.people} người · Thời lượng: ${currentPlan.dayLabel} · Dự toán: ${fmtVnd(currentPlan.budget?.estimated)}`,
        ''
      ];
      (currentPlan.daysPlan || []).forEach((d) => {
        lines.push(`--- NGÀY ${d.day}: ${d.theme} ---`);
        (d.stops || []).filter((s) => s.selected !== false).forEach((s) => {
          lines.push(`  • ${s.time} | ${s.name} (${s.areaBadge}) — ~${fmtVnd(s.estPerPerson)}/người`);
        });
        lines.push('');
      });
      const ocopPicked = (currentPlan.ocopRecommendations || []).filter((o) => o.selected !== false);
      if (ocopPicked.length) {
        lines.push('Đặc sản OCOP gợi ý:');
        ocopPicked.forEach((o) => lines.push(`  ★ ${o.name} (${o.origin}) — ~${fmtVnd(o.estimatedPrice)}`));
      }
      try {
        await navigator.clipboard.writeText(lines.join('\n'));
        showToast('Đã sao chép toàn bộ lịch trình!');
      } catch (_) {
        showToast('Trình duyệt không hỗ trợ sao chép tự động.');
      }
    });
  }

  if (btnPrintTrip) {
    btnPrintTrip.addEventListener('click', () => window.print());
  }

  // Auto-generate if navigated with ?prompt=...
  if (initConfig.initialPrompt) {
    runGenerate(initConfig.initialPrompt);
  }
})();
