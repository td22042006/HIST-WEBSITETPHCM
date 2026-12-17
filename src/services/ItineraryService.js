/**
 * LECO-LINK AI Itinerary Service
 * Parses natural-language Vietnamese & English prompts, scores verified HCMC destinations
 * from SQLite (localities + locality_spots + Bình Lợi curated stops), matches authentic
 * OCOP 4-5★ specialties, sequences geo-coherent day timelines, and computes realistic VND budgets.
 */
const db = require('../core/database');

function stripAccents(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function parseFirstVnd(costStr) {
  const txt = String(costStr || '').toLowerCase();
  if (!txt || txt.includes('miễn phí') || txt.includes('mien phi')) {
    // Check if there's an optional workshop/eating price mentioned on line 2
    const m = txt.match(/(\d{2,3})[.,](\d{3})/);
    if (m && (txt.includes('ăn') || txt.includes('workshop'))) {
      return parseInt(m[1] + m[2], 10);
    }
    return 0;
  }
  const m = txt.match(/(\d{2,3})[.,](\d{3})/);
  if (m) return parseInt(m[1] + m[2], 10);
  return 50000;
}

// Verified Bình Lợi / Bình Chánh signature stops (featured in LECO-LINK official promo video)
const BINH_LOI_VERIFIED_STOPS = [
  {
    id: 'binh-loi-lang-mai-vang',
    locality_id: 'binh-chanh',
    name: 'Làng Mai Vàng Bình Lợi',
    slug: 'lang-mai-vang-binh-loi',
    type: 'craft',
    categoryLabel: 'Làng nghề & Sinh thái',
    areaBadge: 'Xã Bình Lợi, Bình Chánh',
    cover_image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Hoa_mai.jpg?width=700',
    fallback_image: '/images/destinations/can-gio.jpg',
    description: 'Thủ phủ mai vàng hơn 600 ha thanh bình giữa ngoại thành TP.HCM, trải nghiệm chăm sóc cây cảnh, thưởng trà cùng nghệ nhân nhà vườn.',
    open_hours: '07:00 - 17:30 hàng ngày',
    cost: 'Miễn phí tham quan • Trải nghiệm nhà vườn: 60.000đ/người',
    ticketCost: 60000,
    durationMin: 110,
    lat: 10.7536,
    lng: 106.5055,
    detailUrl: '/dia-phuong/binh-chanh/kham-pha/lang-mai-vang-binh-loi',
    isExternal: false,
    aiReason: 'Điểm nhấn biểu tượng của Bình Lợi với không gian vườn mai xanh mát và các nghệ nhân bản địa vô cùng hiếu khách.'
  },
  {
    id: 'binh-loi-chua-thanh-tam',
    locality_id: 'binh-chanh',
    name: 'Chùa Thanh Tâm (Phật Cô Đơn)',
    slug: 'chua-thanh-tam',
    type: 'temple',
    categoryLabel: 'Tâm linh & Thanh bình',
    areaBadge: 'Bình Lợi, Bình Chánh',
    cover_image: 'https://images.unsplash.com/photo-1528181304800-259b08848526?auto=format&fit=crop&w=800&q=80',
    fallback_image: '/images/hero/hcmc-skyline.jpg',
    description: 'Ngôi cổ tự uy nghiêm với bảo tượng Phật Thích Ca cao lớn giữa khuôn viên xanh mát, không gian tĩnh tại rất được du khách yêu mến.',
    open_hours: '06:00 - 18:00 hàng ngày',
    cost: 'Miễn phí',
    ticketCost: 0,
    durationMin: 75,
    lat: 10.7428,
    lng: 106.5194,
    detailUrl: '/dia-phuong/binh-chanh/kham-pha/chua-thanh-tam',
    isExternal: false,
    aiReason: 'Lựa chọn tuyệt vời! Chùa Thanh Tâm là một trong những điểm đến được yêu thích nhất tại Bình Lợi với không gian thanh bình và cộng đồng địa phương thân thiện.'
  },
  {
    id: 'binh-loi-lang-nhang-le-minh-xuan',
    locality_id: 'binh-chanh',
    name: 'Làng Nhang Lê Minh Xuân',
    slug: 'lang-nhang-le-minh-xuan',
    type: 'craft',
    categoryLabel: 'Làng nghề Truyền thống',
    areaBadge: 'Bình Chánh, TP.HCM',
    cover_image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80',
    fallback_image: '/images/hero/hcmc-skyline.jpg',
    description: 'Làng nghề se nhang truyền thống hơn 90 năm tuổi rực rỡ sắc đỏ vàng dưới nắng, du khách có thể tự tay se nhang thơm thảo mộc.',
    open_hours: '07:30 - 16:30 hàng ngày',
    cost: 'Tham quan miễn phí • Workshop se nhang: 50.000đ/người',
    ticketCost: 50000,
    durationMin: 90,
    lat: 10.7312,
    lng: 106.5131,
    detailUrl: '/dia-phuong/binh-chanh/kham-pha/lang-nhang-le-minh-xuan',
    isExternal: false,
    aiReason: 'Góc check-in văn hóa làng nghề độc bản và là nơi mua nhang thảo mộc thủ công đạt chuẩn OCOP ngay tại xưởng.'
  },
  {
    id: 'binh-loi-lang-le-bau-co',
    locality_id: 'binh-chanh',
    name: 'Công viên Văn hóa Láng Le - Bàu Cò',
    slug: 'lang-le-bau-co',
    type: 'nature',
    categoryLabel: 'Sinh thái & Ẩm thực vườn',
    areaBadge: 'Bình Chánh, TP.HCM',
    cover_image: '/images/destinations/can-gio.jpg',
    fallback_image: '/images/hero/hcmc-skyline.jpg',
    description: 'Khu sinh thái xanh rợp bóng cây với hồ nước, khu di tích lịch sử và ẩm thực đồng quê chuẩn vị miền Tây ngay giữa TP.HCM.',
    open_hours: '07:00 - 18:00 hàng ngày',
    cost: 'Miễn phí vào cổng • Ẩm thực vườn: 120.000đ/người',
    ticketCost: 0,
    mealCost: 130000,
    durationMin: 105,
    lat: 10.7395,
    lng: 106.5262,
    detailUrl: '/dia-phuong/binh-chanh/kham-pha/lang-le-bau-co',
    isExternal: false,
    aiReason: 'Điểm dừng nghỉ trưa và thưởng thức ẩm thực đồng quê siêu hợp lý sau buổi sáng khám phá làng nghề Bình Lợi.'
  }
];

const OCOP_PRICE_MAP = {
  'mat-ong-can-gio': { price: 220000, unit: 'Chai 500ml', localities: ['can-gio', 'quan-1', 'binh-chanh'] },
  'rau-vietgap-cu-chi': { price: 85000, unit: 'Giỏ nông sản 2kg', localities: ['cu-chi', 'binh-chanh'] },
  'ca-phe-rang-xay': { price: 165000, unit: 'Gói 500g rang mộc', localities: ['quan-1', 'thu-duc', 'quan-4'] },
  'kho-ca-dua-can-gio': { price: 290000, unit: 'Gói 500g hút chân không', localities: ['can-gio', 'quan-4'] },
  'thu-cong-my-nghe': { price: 140000, unit: 'Set nhang trầm / mây tre', localities: ['binh-chanh', 'quan-1', 'thu-duc'] },
  'banh-trang-cu-chi': { price: 75000, unit: 'Xấp đặc sản Phú Hòa Đông', localities: ['cu-chi', 'binh-chanh', 'quan-1'] }
};

const TYPE_LABELS = {
  culture: 'Di sản & Văn hóa',
  nature: 'Sinh thái & Thiên nhiên',
  food: 'Ẩm thực Bản địa',
  craft: 'Làng nghề & OCOP',
  temple: 'Tâm linh & Kiến trúc'
};

function parsePrompt(rawPrompt, explicitOpts = {}) {
  const text = String(rawPrompt || '').trim();
  const norm = stripAccents(text);

  // 1. Duration (days)
  let days = explicitOpts.days ? Number(explicitOpts.days) : 0;
  if (!days) {
    if (/(nua ngay|half day|3 gio|4 gio|buoi sang|buoi chieu)/.test(norm)) {
      days = 0.5;
    } else {
      const mDay = norm.match(/(\d+)\s*(ngay|day|days|n\d+d)/);
      if (mDay) {
        days = Math.min(3, Math.max(1, parseInt(mDay[1], 10)));
      } else if (/(cuoi tuan|weekend|2n1d|t7\s*-\s*cn|thu 7.*chu nhat)/.test(norm)) {
        days = 2;
      } else {
        days = 1;
      }
    }
  }

  // 2. Travelers (people)
  let people = explicitOpts.people ? Number(explicitOpts.people) : 0;
  if (!people) {
    const mPpl = norm.match(/(\d+)\s*(nguoi|khach|ban|people|person|pax|adults?)/);
    if (mPpl) {
      people = Math.min(20, Math.max(1, parseInt(mPpl[1], 10)));
    } else if (/(cap doi|couple|hai dua|2 dua|nguoi yeu)/.test(norm)) {
      people = 2;
    } else if (/(gia dinh|family|nha minh|bo me)/.test(norm)) {
      people = 4;
    } else if (/(nhom ban|team|lop|cong ty|group)/.test(norm)) {
      people = 5;
    } else if (/(mot minh|1 minh|solo)/.test(norm)) {
      people = 1;
    } else {
      people = 2;
    }
  }

  // 3. Budget (VND total)
  let budgetTarget = explicitOpts.budget ? Number(explicitOpts.budget) : 0;
  if (!budgetTarget) {
    // e.g. "1.5 trieu", "1,5tr", "1tr5", "2 trieu", "800k", "1500000"
    const mTrHalf = norm.match(/(\d+)\s*tr\s*(\d)/);
    const mTrDec = norm.match(/(\d+(?:[.,]\d+)?)\s*(trieu|tr\b|m\b|million)/);
    const mK = norm.match(/(\d{2,4})\s*(k\b|nghin|ngan)/);
    const mRaw = norm.match(/(\d{1,2}[.,]\d{3}[.,]\d{3}|\d{6,8})/);

    if (mTrHalf) {
      budgetTarget = parseInt(mTrHalf[1], 10) * 1000000 + parseInt(mTrHalf[2], 10) * 100000;
    } else if (mTrDec) {
      budgetTarget = Math.round(parseFloat(mTrDec[1].replace(',', '.')) * 1000000);
    } else if (mK) {
      budgetTarget = parseInt(mK[1], 10) * 1000;
    } else if (mRaw) {
      budgetTarget = parseInt(mRaw[1].replace(/[.,]/g, ''), 10);
    } else if (/(tiet kiem|gia re|sinh vien|budget|cheap)/.test(norm)) {
      budgetTarget = Math.round(450000 * Math.max(1, Math.ceil(days)) * people);
    } else if (/(thoai mai|cao cap|luxury|sang)/.test(norm)) {
      budgetTarget = Math.round(1400000 * Math.max(1, Math.ceil(days)) * people);
    } else {
      budgetTarget = Math.round(750000 * Math.max(1, Math.ceil(days)) * people);
    }
  }
  budgetTarget = Math.max(250000, Math.min(50000000, budgetTarget));

  // 4. Localities detected
  const detectedLocalities = [];
  if (/(binh loi|binh chanh|lang mai|lang nhang|thanh tam|lang le|xa binh loi)/.test(norm)) detectedLocalities.push('binh-chanh');
  if (/(can gio|rung ngap man|dao khi|rung sac|bien 30|mat ong|ca dua|xa can gio)/.test(norm)) detectedLocalities.push('can-gio');
  if (/(cu chi|dia dao|phu hoa dong|banh trang|ben duoc|xa cu chi)/.test(norm)) detectedLocalities.push('cu-chi');
  if (/(quan 1|q1|trung tam|ben thanh|duc ba|dinh doc lap|nguyen hue|sai gon|phuong ben thanh|district 1)/.test(norm)) detectedLocalities.push('quan-1');
  if (/(quan 4|q4|nha rong|vinh khanh|cau mong|khanh hoi|phuong khanh hoi|district 4)/.test(norm)) detectedLocalities.push('quan-4');
  if (/(thu duc|thu thiem|ao dai|suoi tien|phuong thu duc)/.test(norm)) detectedLocalities.push('thu-duc');

  // 5. Mode / Vibe
  let mode = explicitOpts.mode || 'tours-ocop';
  if (!explicitOpts.mode || explicitOpts.mode === 'auto') {
    if (/(an uong|am thuc|food|street food|dac san|mua sam|ocop|qua tang)/.test(norm)) mode = 'food-ocop';
    else if (/(sinh thai|thien nhien|rung|bien|xanh|lang nghe|eco|nature|chill)/.test(norm)) mode = 'eco';
    else if (/(lich su|di san|bao tang|kien truc|heritage|history|chua|tam linh)/.test(norm)) mode = 'heritage';
    else mode = 'tours-ocop';
  }

  // 6. Optional date label
  let dateLabel = 'Linh hoạt theo lịch của bạn';
  const mDateEn = text.match(/(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2}(?:\s*[--]\s*\d{1,2})?/i);
  const mDateVi = text.match(/(?:ngày\s*)?\d{1,2}(?:\s*[--]\s*\d{1,2})?\/\d{1,2}/i);
  if (mDateEn) dateLabel = mDateEn[0];
  else if (mDateVi) dateLabel = mDateVi[0];
  else if (/(cuoi tuan|weekend)/.test(norm)) dateLabel = 'Cuối tuần (Thứ 7 - Chủ nhật)';

  // 7. Budget tightness flag
  const perPersonPerDay = budgetTarget / (people * Math.max(0.5, days));
  const isTightBudget = perPersonPerDay < 480000;

  return {
    rawPrompt: text,
    norm,
    days,
    people,
    budgetTarget,
    detectedLocalities,
    mode,
    dateLabel,
    isTightBudget
  };
}

function loadVerifiedCatalog() {
  const siteData = db.getPublicSiteData();
  const locMap = new Map(siteData.localities.map((l) => [l.id, l]));
  const dbSpots = db.all('SELECT * FROM locality_spots WHERE is_active = 1 ORDER BY locality_id, sort_order ASC');

  const normalizedSpots = dbSpots.map((sp) => {
    const loc = locMap.get(sp.locality_id) || {};
    const shortLoc = (loc.name || sp.locality_id).split(/\s[\u2014-]\s|\u2014/)[0].trim();
    const ticketCost = parseFirstVnd(sp.cost);
    const mealCost = sp.type === 'food' ? 120000 : 0;
    return {
      id: sp.id,
      locality_id: sp.locality_id,
      name: sp.name,
      slug: sp.slug,
      type: sp.type || 'culture',
      categoryLabel: TYPE_LABELS[sp.type] || loc.category || 'Điểm đến bản địa',
      areaBadge: loc.area || shortLoc,
      cover_image: sp.cover_image || loc.image || '/images/hero/hcmc-skyline.jpg',
      fallback_image: loc.fallbackImage || '/images/hero/hcmc-skyline.jpg',
      description: sp.short_desc || sp.description || loc.description || '',
      open_hours: sp.open_hours || '07:30 - 17:30',
      cost: sp.cost || 'Miễn phí',
      ticketCost,
      mealCost,
      durationMin: sp.type === 'nature' ? 115 : (sp.type === 'food' ? 90 : 85),
      lat: Number(sp.lat) || Number(loc.lat) || 10.7769,
      lng: Number(sp.lng) || Number(loc.lng) || 106.7009,
      detailUrl: `/dia-phuong/${sp.locality_id}/kham-pha/${sp.slug}`,
      isExternal: false,
      aiReason: sp.highlight
        ? `${sp.highlight} - điểm dừng chuẩn địa phương được kiểm duyệt tại ${shortLoc}.`
        : `Điểm trải nghiệm tiêu biểu tại ${shortLoc}, phù hợp hoàn hảo với nhịp di chuyển và chủ đề hành trình của bạn.`
    };
  });

  // Merge verified Bình Lợi stops if not already in DB
  const existingSlugs = new Set(normalizedSpots.map((s) => s.slug));
  for (const bl of BINH_LOI_VERIFIED_STOPS) {
    if (!existingSlugs.has(bl.slug)) {
      normalizedSpots.push(bl);
    }
  }

  const ocopCatalog = siteData.ocopProducts.map((p) => {
    const meta = OCOP_PRICE_MAP[p.id] || { price: 150000, unit: 'Gói tiêu chuẩn', localities: ['quan-1'] };
    return {
      id: p.id,
      name: p.name,
      origin: p.origin,
      stars: p.stars || 5,
      badge: p.badge || `OCOP ${p.stars || 5}★`,
      image: p.image || '/images/hero/hcmc-skyline.jpg',
      fallbackImage: p.fallbackImage || '/images/hero/hcmc-skyline.jpg',
      description: p.description || '',
      estimatedPrice: meta.price,
      unit: meta.unit,
      localities: meta.localities,
      detailUrl: `/ocop/${p.id}`
    };
  });

  return { localities: siteData.localities, spots: normalizedSpots, ocopCatalog };
}

function scoreSpot(spot, parsed) {
  let score = 10;

  // Strong boost if user explicitly asked for this locality
  if (parsed.detectedLocalities.includes(spot.locality_id)) {
    score += 45;
  }

  // Keyword match directly on spot name or description
  const spotNorm = stripAccents(`${spot.name} ${spot.categoryLabel} ${spot.description}`);
  const words = parsed.norm.split(/\s+/).filter((w) => w.length >= 3);
  for (const w of words) {
    if (spotNorm.includes(w)) score += 6;
  }

  // Mode affinity
  if (parsed.mode === 'eco' && (spot.type === 'nature' || spot.type === 'craft')) score += 18;
  if (parsed.mode === 'heritage' && (spot.type === 'culture' || spot.type === 'temple')) score += 18;
  if (parsed.mode === 'food-ocop' && (spot.type === 'food' || spot.type === 'craft')) score += 20;
  if (parsed.mode === 'tours-ocop') {
    if (spot.type === 'craft' || spot.type === 'nature' || spot.type === 'culture') score += 10;
  }

  // Budget sensitivity
  if (parsed.isTightBudget) {
    if (spot.ticketCost === 0) score += 14;
    else if (spot.ticketCost > 120000) score -= 16;
  }

  return score;
}

function selectRouteLocalities(parsed) {
  if (parsed.detectedLocalities.length > 0) {
    const locs = [...parsed.detectedLocalities];
    // For multi-day trips where only 1 locality was named, pair a complementary nearby locality for Day 2
    if (parsed.days >= 2 && locs.length === 1) {
      const pairing = {
        'binh-chanh': 'quan-1',
        'can-gio': 'quan-4',
        'cu-chi': 'binh-chanh',
        'quan-1': 'quan-4',
        'quan-4': 'thu-duc',
        'thu-duc': 'quan-1'
      };
      const pair = pairing[locs[0]] || 'quan-1';
      if (!locs.includes(pair)) locs.push(pair);
    }
    if (parsed.days >= 3 && locs.length < 3) {
      for (const fallback of ['can-gio', 'quan-1', 'cu-chi']) {
        if (!locs.includes(fallback)) locs.push(fallback);
        if (locs.length >= 3) break;
      }
    }
    return locs;
  }

  // Default curated multi-experience routes by mode
  if (parsed.mode === 'eco') return parsed.days >= 2 ? ['can-gio', 'binh-chanh', 'cu-chi'] : ['can-gio'];
  if (parsed.mode === 'heritage') return parsed.days >= 2 ? ['quan-1', 'cu-chi', 'quan-4'] : ['quan-1', 'quan-4'];
  if (parsed.mode === 'food-ocop') return parsed.days >= 2 ? ['binh-chanh', 'quan-4', 'can-gio'] : ['quan-1', 'quan-4'];
  return parsed.days >= 2 ? ['binh-chanh', 'quan-1', 'can-gio'] : ['quan-1', 'quan-4'];
}

function buildDayTimeSlots(stopsCount, isHalfDay) {
  if (isHalfDay) return ['08:00', '10:00', '11:45'];
  if (stopsCount <= 3) return ['08:30', '11:30', '15:00'];
  return ['08:00', '10:30', '13:30', '16:30'];
}

function generateItinerary(rawPrompt, explicitOpts = {}) {
  const promptText = (rawPrompt || '').trim() || 'Lên lịch trình 2 ngày khám phá Bình Lợi và trung tâm TP.HCM cho 2 người, trải nghiệm bản địa & OCOP';
  const parsed = parsePrompt(promptText, explicitOpts);
  const { localities, spots, ocopCatalog } = loadVerifiedCatalog();
  const locMap = new Map(localities.map((l) => [l.id, l]));

  const targetLocalities = selectRouteLocalities(parsed);
  const numDays = parsed.days < 1 ? 1 : Math.round(parsed.days);
  const isHalfDay = parsed.days < 1;
  const stopsPerDay = isHalfDay ? 3 : 4;

  // Group scored spots by locality
  const scoredAll = spots
    .map((sp) => ({ ...sp, _score: scoreSpot(sp, parsed) }))
    .sort((a, b) => b._score - a._score);

  const usedSpotIds = new Set();
  const daysPlan = [];
  let globalOrder = 1;

  for (let d = 0; d < numDays; d++) {
    const primaryLocId = targetLocalities[d % targetLocalities.length];
    const secondaryLocId = targetLocalities[(d + 1) % targetLocalities.length];
    const primaryLoc = locMap.get(primaryLocId);
    const primaryName = primaryLoc ? primaryLoc.name.split(/\s[\u2014-]\s|\u2014/)[0].trim() : 'TP.HCM';

    // Prefer spots in primaryLocId first, then top complementary stops
    let dayCandidates = scoredAll.filter((s) => s.locality_id === primaryLocId && !usedSpotIds.has(s.id));
    if (dayCandidates.length < stopsPerDay) {
      const extra = scoredAll.filter((s) => s.locality_id === secondaryLocId && !usedSpotIds.has(s.id));
      dayCandidates = dayCandidates.concat(extra);
    }
    if (dayCandidates.length < stopsPerDay) {
      const rest = scoredAll.filter((s) => !usedSpotIds.has(s.id) && !dayCandidates.includes(s));
      dayCandidates = dayCandidates.concat(rest);
    }

    const picked = dayCandidates.slice(0, stopsPerDay);
    // Sequence thoughtfully: temple/nature/culture morning -> food midday/evening -> riverside/walk evening
    const phaseWeight = { temple: 1, nature: 2, craft: 3, culture: 3, food: 4 };
    picked.sort((a, b) => (phaseWeight[a.type] || 3) - (phaseWeight[b.type] || 3));

    const timeSlots = buildDayTimeSlots(picked.length, isHalfDay);
    const dayStops = picked.map((sp, idx) => {
      usedSpotIds.add(sp.id);
      const stopEstPerPerson = (sp.ticketCost || 0) + (sp.mealCost || (idx === 2 ? 95000 : 25000));
      return {
        order: globalOrder++,
        dayIndex: d + 1,
        time: timeSlots[idx] || '16:00',
        id: sp.id,
        name: sp.name,
        localityId: sp.locality_id,
        areaBadge: sp.areaBadge,
        category: sp.categoryLabel,
        type: sp.type,
        image: sp.cover_image,
        fallbackImage: sp.fallback_image,
        description: sp.description,
        aiReason: sp.aiReason,
        openHours: sp.open_hours,
        costLabel: sp.cost,
        ticketCost: sp.ticketCost || 0,
        foodDrinkCost: sp.mealCost || (idx === 2 ? 95000 : 25000),
        estPerPerson: stopEstPerPerson,
        durationMin: sp.durationMin,
        lat: sp.lat,
        lng: sp.lng,
        detailUrl: sp.detailUrl,
        isExternal: Boolean(sp.isExternal),
        verifiedLabel: 'Kiểm duyệt chính thống địa phương',
        selected: true
      };
    });

    const themeNames = {
      'binh-chanh': 'Xã Bình Lợi - Làng Nghề, Vườn Mai & Thanh Bình Ngoại Thành',
      'can-gio': 'Xã Cần Giờ - Rừng Ngập Mặn, Biển Xanh & Đặc Sản Biển Rừng',
      'cu-chi': 'Xã Củ Chi - Huyền Thoại Địa Đạo & Làng Nghề Bánh Tráng',
      'quan-1': 'Phường Bến Thành - Dấu Ấn Di Sản 300 Năm & Nhịp Sống Trung Tâm',
      'quan-4': 'Phường Khánh Hội - Di Tích Bến Nhà Rồng & Thiên Đường Ẩm Thực',
      'thu-duc': 'Phường Thủ Đức - Không Gian Văn Hóa, Áo Dài & Bờ Sông Sáng Tạo'
    };

    daysPlan.push({
      day: d + 1,
      localityId: primaryLocId,
      localityName: primaryName,
      theme: themeNames[primaryLocId] || `Khám phá ${primaryName}`,
      stops: dayStops
    });
  }

  // Match OCOP 4-5★ products relevant to the localities in this itinerary
  const routeLocIds = Array.from(new Set(daysPlan.flatMap((d) => d.stops.map((s) => s.localityId))));
  const matchedOcop = ocopCatalog
    .map((p) => {
      const hit = p.localities.some((lid) => routeLocIds.includes(lid));
      const directMention = parsed.norm.includes(stripAccents(p.name).split(' ')[0]);
      return { ...p, _score: (hit ? 20 : 0) + (directMention ? 30 : 0) + p.stars };
    })
    .sort((a, b) => b._score - a._score)
    .slice(0, 4)
    .map((p, idx) => ({
      id: p.id,
      name: p.name,
      origin: p.origin,
      stars: p.stars,
      badge: p.badge,
      image: p.image,
      fallbackImage: p.fallbackImage,
      description: p.description,
      estimatedPrice: p.estimatedPrice,
      unit: p.unit,
      detailUrl: p.detailUrl,
      // Auto-select top 1-2 OCOP items while staying inside target budget
      selected: parsed.isTightBudget ? idx === 0 : idx < 2
    }));

  // Calculate realistic VND budget breakdown & auto-fit within target budget when feasible
  const allStops = daysPlan.flatMap((d) => d.stops);
  const ticketsTotal = allStops.reduce((sum, s) => sum + s.ticketCost * parsed.people, 0);
  let foodTotal = allStops.reduce((sum, s) => sum + s.foodDrinkCost * parsed.people, 0);
  const hasOuter = routeLocIds.some((id) => ['can-gio', 'cu-chi', 'binh-chanh'].includes(id));
  const transportPerDay = hasOuter ? (parsed.isTightBudget ? 120000 : 180000) : 95000;
  const transportTotal = transportPerDay * numDays;
  let ocopTotal = matchedOcop.filter((o) => o.selected).reduce((sum, o) => sum + o.estimatedPrice, 0);
  let totalEstimated = ticketsTotal + foodTotal + transportTotal + ocopTotal;

  // Smart budget auto-fit ("Keeps within your budget")
  if (totalEstimated > parsed.budgetTarget) {
    // 1. Reduce optional non-meal drink buffer on sightseeing stops first
    allStops.forEach((s) => {
      if (totalEstimated > parsed.budgetTarget && s.type !== 'food' && s.foodDrinkCost > 0) {
        const saved = s.foodDrinkCost * parsed.people;
        s.foodDrinkCost = 0;
        s.estPerPerson = s.ticketCost;
        foodTotal -= saved;
        totalEstimated -= saved;
      }
    });
    // 2. Keep only 1 auto-picked OCOP item if still above budget (all 4 remain selectable)
    const pickedOcop = matchedOcop.filter((o) => o.selected);
    for (let i = pickedOcop.length - 1; i >= 1 && totalEstimated > parsed.budgetTarget; i--) {
      pickedOcop[i].selected = false;
      ocopTotal -= pickedOcop[i].estimatedPrice;
      totalEstimated -= pickedOcop[i].estimatedPrice;
    }
  }

  // Build personalized LECO-LINK AI insight summary
  const locNamesJoined = routeLocIds
    .map((id) => (locMap.get(id)?.name || id).split(/\s[\u2014-]\s|\u2014/)[0].trim())
    .join(' · ');

  const modeTitleMap = {
    'tours-ocop': 'Hành trình Bản địa & OCOP',
    heritage: 'Hành trình Di sản & Văn hóa',
    eco: 'Hành trình Sinh thái & Làng nghề',
    'food-ocop': 'Hành trình Ẩm thực & Đặc sản OCOP'
  };

  const dayText = isHalfDay ? 'Nửa ngày' : `${numDays} ngày`;
  const title = `${modeTitleMap[parsed.mode] || 'Hành trình TP.HCM'}: ${locNamesJoined} (${dayText})`;
  const withinBudget = totalEstimated <= parsed.budgetTarget;
  const diff = Math.abs(parsed.budgetTarget - totalEstimated);

  const aiInsight = withinBudget
    ? `LECO-LINK AI đã chọn lọc ${allStops.length} điểm đến được kiểm duyệt chính thống tại ${locNamesJoined} kèm ${matchedOcop.length} đặc sản OCOP 4-5★ nổi bật. Lộ trình tối ưu cung đường cho ${parsed.people} người trong ${dayText.toLowerCase()}, dự toán chỉ khoảng ${totalEstimated.toLocaleString('vi-VN')}đ - tiết kiệm ${diff.toLocaleString('vi-VN')}đ so với ngân sách mục tiêu!`
    : `LECO-LINK AI đã thiết kế ${allStops.length} điểm trải nghiệm tinh hoa tại ${locNamesJoined} cho ${parsed.people} người (${dayText.toLowerCase()}). Bạn có thể bỏ tích bớt điểm tham quan hoặc đặc sản OCOP bên dưới để hạ chi phí gọn trong mức ${parsed.budgetTarget.toLocaleString('vi-VN')}đ.`;

  // Featured AI spotlight (like the Chùa Thanh Tâm dark glass popup in the reference video!)
  const spotlightStop = allStops[0] || null;

  return {
    id: `plan-${Date.now()}`,
    title,
    prompt: promptText,
    mode: parsed.mode,
    days: parsed.days,
    dayLabel: dayText,
    people: parsed.people,
    dateLabel: parsed.dateLabel,
    localitiesCovered: routeLocIds,
    localitiesLabel: locNamesJoined,
    aiInsight,
    spotlight: spotlightStop
      ? {
          stopName: spotlightStop.name,
          areaBadge: spotlightStop.areaBadge,
          image: spotlightStop.image,
          message: spotlightStop.aiReason
        }
      : null,
    daysPlan,
    ocopRecommendations: matchedOcop,
    budget: {
      target: parsed.budgetTarget,
      estimated: totalEstimated,
      perPerson: Math.round(totalEstimated / Math.max(1, parsed.people)),
      withinBudget,
      breakdown: {
        transport: transportTotal,
        tickets: ticketsTotal,
        food: foodTotal,
        ocop: ocopTotal
      }
    },
    verifiedCount: allStops.length,
    generatedAt: new Date().toISOString()
  };
}

function refineItinerary(previousPrompt, instruction, currentOpts = {}) {
  const combinedPrompt = `${previousPrompt || ''}. Điều chỉnh thêm: ${instruction || ''}`.trim();
  const parsedInstruction = parsePrompt(instruction || '', {});
  // Override explicitly mentioned fields from the refinement instruction
  const mergedOpts = { ...currentOpts };
  const normInstr = stripAccents(instruction || '');
  if (/(\d+)\s*(ngay|day)|nua ngay|cuoi tuan/.test(normInstr)) mergedOpts.days = parsedInstruction.days;
  if (/(\d+)\s*(nguoi|khach|people)|cap doi|gia dinh|mot minh/.test(normInstr)) mergedOpts.people = parsedInstruction.people;
  if (/(\d+)\s*(k\b|tr|trieu|nghin)|tiet kiem|re hon|giam ngan sach/.test(normInstr)) {
    mergedOpts.budget = parsedInstruction.budgetTarget;
  }
  return generateItinerary(combinedPrompt, mergedOpts);
}

module.exports = {
  parsePrompt,
  loadVerifiedCatalog,
  generateItinerary,
  refineItinerary
};
