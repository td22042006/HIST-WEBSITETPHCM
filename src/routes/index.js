const express = require('express');
const router = express.Router();
const HomeController = require('../controllers/HomeController');
const MicrositeController = require('../controllers/MicrositeController');
const LocalityAdminController = require('../controllers/LocalityAdminController');
const AuthController = require('../controllers/AuthController');
const AdminController = require('../controllers/AdminController');
const { ensureAdmin, ensureSuperAdmin, ensureLocalityAdmin, ensureMerchant, ensureCityVisitor } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Public City Portal Routes
router.get('/', HomeController.index);
router.get('/ocop', HomeController.ocopList);
router.get('/ocop/:id', HomeController.ocopDetail);
router.get('/dia-phuong', HomeController.localitiesList);
router.get('/ban-do', HomeController.mapPage);
router.get('/tin-tuc', HomeController.newsList);
router.get('/tin-tuc/:id', HomeController.newsDetail);
router.get('/danh-gia', HomeController.reviewsPage);
router.post('/api/reviews/submit', HomeController.submitReview);
router.get('/api/public-data', HomeController.publicData);

// City-Gate Customer Login (Single Sign-On required before entering locality microsites)
router.get('/dang-nhap', HomeController.visitorLoginPage);
router.post('/dang-nhap', HomeController.handleVisitorLogin);
router.get('/dang-xuat', HomeController.visitorLogout);
router.get('/auth/google', HomeController.googleAuthStart);
router.get('/auth/google/callback', HomeController.googleAuthCallback);
router.get('/auth/facebook', HomeController.facebookAuthStart);
router.get('/auth/facebook/callback', HomeController.facebookAuthCallback);

// ─── Locality Admin Panel (/dia-phuong/:slug/admin/...) ──────────
router.get('/dia-phuong/:slug/admin', ensureLocalityAdmin, LocalityAdminController.dashboard);
router.get('/dia-phuong/:slug/admin/destinations', ensureLocalityAdmin, LocalityAdminController.destinationsPage);
router.post('/dia-phuong/:slug/api/admin/destinations/save', ensureLocalityAdmin, LocalityAdminController.saveDestination);
router.post('/dia-phuong/:slug/api/admin/destinations/delete', ensureLocalityAdmin, LocalityAdminController.deleteDestination);

router.get('/dia-phuong/:slug/admin/shops', ensureLocalityAdmin, LocalityAdminController.shopsPage);
router.post('/dia-phuong/:slug/api/admin/shops/save', ensureLocalityAdmin, LocalityAdminController.saveShop);
router.post('/dia-phuong/:slug/api/admin/shops/approve', ensureLocalityAdmin, LocalityAdminController.approveShopItem);
router.post('/dia-phuong/:slug/api/admin/shops/delete', ensureLocalityAdmin, LocalityAdminController.deleteShop);

router.get('/dia-phuong/:slug/admin/merchants', ensureLocalityAdmin, LocalityAdminController.merchantsPage);
router.post('/dia-phuong/:slug/api/admin/merchants/create', ensureLocalityAdmin, LocalityAdminController.createMerchant);
router.post('/dia-phuong/:slug/api/admin/merchants/review', ensureLocalityAdmin, LocalityAdminController.reviewMerchant);
router.post('/dia-phuong/:slug/api/admin/merchants/delete', ensureLocalityAdmin, LocalityAdminController.deleteMerchant);

router.get('/dia-phuong/:slug/admin/reviews', ensureLocalityAdmin, LocalityAdminController.reviewsPage);
router.post('/dia-phuong/:slug/api/admin/reviews/delete', ensureLocalityAdmin, LocalityAdminController.deleteReview);

router.get('/dia-phuong/:slug/admin/chat', ensureLocalityAdmin, LocalityAdminController.chatPage);
router.post('/dia-phuong/:slug/api/admin/chat/reply', ensureLocalityAdmin, LocalityAdminController.replyChat);

router.get('/dia-phuong/:slug/admin/events', ensureLocalityAdmin, LocalityAdminController.eventsPage);
router.post('/dia-phuong/:slug/api/admin/events/save', ensureLocalityAdmin, LocalityAdminController.saveEvent);
router.post('/dia-phuong/:slug/api/admin/events/delete', ensureLocalityAdmin, LocalityAdminController.deleteEvent);

router.get('/dia-phuong/:slug/admin/posters', ensureLocalityAdmin, LocalityAdminController.postersPage);
router.post('/dia-phuong/:slug/api/admin/posters/save', ensureLocalityAdmin, LocalityAdminController.savePoster);
router.post('/dia-phuong/:slug/api/admin/posters/delete', ensureLocalityAdmin, LocalityAdminController.deletePoster);

router.get('/dia-phuong/:slug/admin/settings', ensureLocalityAdmin, LocalityAdminController.settingsPage);
router.post('/dia-phuong/:slug/api/admin/settings', ensureLocalityAdmin, LocalityAdminController.saveSettings);

// ─── Merchant / Shop Owner Portal (/dia-phuong/:slug/merchant) ──
router.get('/dia-phuong/:slug/merchant', ensureMerchant, LocalityAdminController.merchantHome);
router.post('/dia-phuong/:slug/merchant/register', ensureMerchant, LocalityAdminController.merchantRegister);
router.post('/dia-phuong/:slug/merchant/shops/save', ensureMerchant, LocalityAdminController.merchantSaveShop);
router.post('/dia-phuong/:slug/merchant/shops/delete', ensureMerchant, LocalityAdminController.merchantDeleteShop);

// ─── Locality Microsite Visitor Routes (Protected by City-Gate SSO) ─
router.get('/dia-phuong/:slug/dang-nhap', MicrositeController.loginPage);
router.post('/dia-phuong/:slug/dang-nhap', MicrositeController.handleLogin);
router.get('/dia-phuong/:slug/dang-xuat', MicrositeController.logout);

router.get('/dia-phuong/:slug/kham-pha/audio/:spotSlug', ensureCityVisitor, MicrositeController.exploreAudio);
router.get('/dia-phuong/:slug/kham-pha/:spotSlug', ensureCityVisitor, MicrositeController.exploreShow);
router.get('/dia-phuong/:slug/kham-pha', ensureCityVisitor, MicrositeController.exploreList);

router.get('/dia-phuong/:slug/shop', ensureCityVisitor, MicrositeController.shopList);
router.get('/dia-phuong/:slug/shop/:shopId', ensureCityVisitor, MicrositeController.shopShow);
router.get('/dia-phuong/:slug/my-shops', ensureCityVisitor, MicrositeController.myShops);
router.post('/dia-phuong/:slug/api/shop/book', ensureCityVisitor, MicrositeController.bookShop);
router.post('/dia-phuong/:slug/api/shop/cancel', ensureCityVisitor, MicrositeController.cancelShopBooking);

router.get('/dia-phuong/:slug/cong-dong', ensureCityVisitor, MicrositeController.reviews);
router.post('/dia-phuong/:slug/api/reviews', ensureCityVisitor, upload.single('image'), MicrositeController.createReview);
router.post('/dia-phuong/:slug/api/reviews/like', ensureCityVisitor, MicrositeController.toggleReviewLike);
router.post('/dia-phuong/:slug/api/reviews/comment', ensureCityVisitor, MicrositeController.addReviewComment);
router.post('/dia-phuong/:slug/api/reviews/delete', ensureCityVisitor, MicrositeController.deleteReview);

router.post('/dia-phuong/:slug/api/spot/like', ensureCityVisitor, MicrositeController.toggleSpotLike);
router.post('/dia-phuong/:slug/api/spot/save', ensureCityVisitor, MicrositeController.toggleSpotSave);

router.get('/dia-phuong/:slug/hanh-trinh', ensureCityVisitor, MicrositeController.journeyHome);
router.get('/dia-phuong/:slug/onboarding', ensureCityVisitor, MicrositeController.onboarding);
router.get('/dia-phuong/:slug/hanh-trinh-cua-toi', ensureCityVisitor, MicrositeController.myJourney);
router.post('/dia-phuong/:slug/api/journey/generate', ensureCityVisitor, MicrositeController.generateJourney);
router.post('/dia-phuong/:slug/api/journey/add-spot', ensureCityVisitor, MicrositeController.addSpotToJourney);
router.post('/dia-phuong/:slug/api/journey/lock-toggle', ensureCityVisitor, MicrositeController.toggleJourneyLock);
router.post('/dia-phuong/:slug/api/journey/complete-stop', ensureCityVisitor, MicrositeController.toggleJourneyStop);
router.post('/dia-phuong/:slug/api/journey/delete', ensureCityVisitor, MicrositeController.deleteJourney);

router.get('/dia-phuong/:slug/su-kien/:eventId', ensureCityVisitor, MicrositeController.eventShow);
router.get('/dia-phuong/:slug/ban-do', ensureCityVisitor, MicrositeController.mapPage);
router.get('/dia-phuong/:slug/checkin', ensureCityVisitor, MicrositeController.checkinPage);
router.post('/dia-phuong/:slug/api/checkin', ensureCityVisitor, MicrositeController.checkinApi);
router.get('/dia-phuong/:slug/passport', ensureCityVisitor, MicrositeController.passportPage);

router.get('/dia-phuong/:slug/ho-so', ensureCityVisitor, MicrositeController.profilePage);
router.get('/dia-phuong/:slug/ho-tro', ensureCityVisitor, MicrositeController.chatPage);
router.get('/dia-phuong/:slug/api/chat', ensureCityVisitor, MicrositeController.chatGetApi);
router.post('/dia-phuong/:slug/api/chat', ensureCityVisitor, MicrositeController.chatSendApi);
router.get('/dia-phuong/:slug/api/stats/realtime', MicrositeController.realtimeStatsApi);

router.get('/dia-phuong/:slug', ensureCityVisitor, MicrositeController.home);
router.get('/dia-phuong/:id', ensureCityVisitor, HomeController.localityDetail);

// ─── Admin & Partner Authentication ───────────────────────────────
router.get('/admin/login', AuthController.loginPage);
router.post('/admin/login', AuthController.handleLogin);
router.get('/admin/logout', AuthController.logout);

// ─── City-Level Admin Protected Views & APIs ─────────────────────
router.get('/admin', ensureAdmin, AdminController.dashboard);
router.get('/admin/settings', ensureAdmin, AdminController.settingsPage);
router.get('/admin/ocop', ensureAdmin, AdminController.ocopPage);
router.get('/admin/localities', ensureAdmin, AdminController.localitiesPage);
router.get('/admin/news', ensureAdmin, AdminController.newsPage);
router.get('/admin/reviews', ensureAdmin, AdminController.reviewsPage);
router.get('/admin/users', ensureAdmin, ensureSuperAdmin, AdminController.usersPage);

router.post('/api/admin/upload', ensureAdmin, upload.single('image'), AdminController.uploadImage);
router.post('/api/admin/settings', ensureAdmin, AdminController.updateSettings);

router.post('/api/admin/ocop/save', ensureAdmin, AdminController.saveOcop);
router.post('/api/admin/ocop/toggle', ensureAdmin, AdminController.toggleOcop);
router.post('/api/admin/ocop/delete', ensureAdmin, AdminController.deleteOcop);

router.post('/api/admin/localities/save', ensureAdmin, AdminController.saveLocality);
router.post('/api/admin/localities/toggle', ensureAdmin, AdminController.toggleLocality);
router.post('/api/admin/localities/delete', ensureAdmin, AdminController.deleteLocality);

router.post('/api/admin/news/save', ensureAdmin, AdminController.saveNews);
router.post('/api/admin/news/toggle', ensureAdmin, AdminController.toggleNews);
router.post('/api/admin/news/delete', ensureAdmin, AdminController.deleteNews);

router.post('/api/admin/reviews/save', ensureAdmin, AdminController.saveReview);
router.post('/api/admin/reviews/delete', ensureAdmin, AdminController.deleteReview);

router.post('/api/admin/users/create', ensureAdmin, ensureSuperAdmin, AdminController.createUser);
router.post('/api/admin/users/update', ensureAdmin, ensureSuperAdmin, AdminController.updateUser);
router.post('/api/admin/users/delete', ensureAdmin, ensureSuperAdmin, AdminController.deleteUser);

module.exports = router;
