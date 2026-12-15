/**
 * ItineraryController — LECO-LINK AI Journey Planner (/hanh-trinh)
 */
const db = require('../core/database');
const ItineraryService = require('../services/ItineraryService');

function resolveOwnerKey(req) {
  if (req.session && req.session.visitor && req.session.visitor.id) {
    return { key: `visitor:${req.session.visitor.id}`, name: req.session.visitor.full_name || 'Du khách' };
  }
  if (req.session && req.session.user && req.session.user.id) {
    return { key: `user:${req.session.user.id}`, name: req.session.user.full_name || 'Thành viên' };
  }
  if (req.session) {
    if (!req.session.itineraryGuestId) {
      req.session.itineraryGuestId = `guest:${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }
    return { key: req.session.itineraryGuestId, name: 'Du khách' };
  }
  return { key: 'guest:anonymous', name: 'Du khách' };
}

const ItineraryController = {
  page: (req, res) => {
    const siteData = db.getPublicSiteData();
    const owner = resolveOwnerKey(req);
    const savedTrips = db.getCityItineraries(owner.key);
    const initialPrompt = String(req.query.prompt || req.query.q || '').trim();
    const initialMode = String(req.query.mode || 'tours-ocop').trim();

    res.render('pages/itinerary', {
      layout: 'layouts/main',
      activePage: 'itinerary',
      title: `AI Thiết Kế Hành Trình — ${siteData.settings.brand_name || 'LECO-LINK'} TP.HCM`,
      metaDescription: 'Trợ lý AI LECO-LINK thiết kế lịch trình du lịch bản địa & mua sắm đặc sản OCOP 4–5★ tại TP. Hồ Chí Minh kèm bản đồ lộ trình và dự toán ngân sách thông minh.',
      siteData,
      savedTrips,
      initialPrompt,
      initialMode
    });
  },

  generate: (req, res) => {
    try {
      const { prompt, mode, days, people, budget } = req.body || {};
      const plan = ItineraryService.generateItinerary(prompt, {
        mode: mode || 'tours-ocop',
        days: days ? Number(days) : undefined,
        people: people ? Number(people) : undefined,
        budget: budget ? Number(budget) : undefined
      });
      return res.json({ ok: true, plan });
    } catch (err) {
      console.error('Itinerary generate error:', err);
      return res.status(500).json({ ok: false, message: 'Không thể tạo hành trình lúc này. Vui lòng thử lại.' });
    }
  },

  refine: (req, res) => {
    try {
      const { previousPrompt, instruction, mode, days, people, budget } = req.body || {};
      if (!instruction || !String(instruction).trim()) {
        return res.status(400).json({ ok: false, message: 'Vui lòng nhập yêu cầu điều chỉnh lộ trình.' });
      }
      const plan = ItineraryService.refineItinerary(previousPrompt, instruction, {
        mode: mode || 'tours-ocop',
        days: days ? Number(days) : undefined,
        people: people ? Number(people) : undefined,
        budget: budget ? Number(budget) : undefined
      });
      return res.json({ ok: true, plan });
    } catch (err) {
      console.error('Itinerary refine error:', err);
      return res.status(500).json({ ok: false, message: 'Không thể cập nhật lộ trình. Vui lòng thử lại.' });
    }
  },

  save: (req, res) => {
    try {
      const { plan } = req.body || {};
      if (!plan || !plan.title) {
        return res.status(400).json({ ok: false, message: 'Dữ liệu hành trình không hợp lệ.' });
      }
      const owner = resolveOwnerKey(req);
      const saved = db.saveCityItinerary({
        ownerKey: owner.key,
        ownerName: owner.name,
        title: plan.title,
        prompt: plan.prompt || '',
        mode: plan.mode || 'tours-ocop',
        days: plan.days || 1,
        people: plan.people || 2,
        budgetTarget: plan.budget?.target || 1500000,
        budgetEstimated: plan.budget?.estimated || 0,
        plan
      });
      return res.json({ ok: true, saved: { ...saved, plan } });
    } catch (err) {
      console.error('Itinerary save error:', err);
      return res.status(500).json({ ok: false, message: 'Không thể lưu hành trình.' });
    }
  },

  listSaved: (req, res) => {
    try {
      const owner = resolveOwnerKey(req);
      const items = db.getCityItineraries(owner.key);
      return res.json({ ok: true, items });
    } catch (err) {
      return res.status(500).json({ ok: false, items: [] });
    }
  },

  removeSaved: (req, res) => {
    try {
      const owner = resolveOwnerKey(req);
      db.deleteCityItinerary(req.params.id, owner.key);
      return res.json({ ok: true });
    } catch (err) {
      return res.status(500).json({ ok: false, message: 'Không thể xóa hành trình.' });
    }
  }
};

module.exports = ItineraryController;
