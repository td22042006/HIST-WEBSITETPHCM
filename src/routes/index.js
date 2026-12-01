const express = require('express');
const router = express.Router();
const HomeController = require('../controllers/HomeController');
const MicrositeController = require('../controllers/MicrositeController');
const AuthController = require('../controllers/AuthController');
const AdminController = require('../controllers/AdminController');
const { ensureAdmin, ensureSuperAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Public Multi-Page Routes (giống kiến trúc Bình Lợi)
router.get('/', HomeController.index);
router.get('/ocop', HomeController.ocopList);
router.get('/ocop/:id', HomeController.ocopDetail);
router.get('/dia-phuong', HomeController.localitiesList);

// Locality Microsite Engine — Full Bình Lợi Feature Parity (/dia-phuong/:slug/...)
router.get('/dia-phuong/:slug/kham-pha/audio/:spotSlug', MicrositeController.exploreAudio);
router.get('/dia-phuong/:slug/kham-pha/:spotSlug', MicrositeController.exploreShow);
router.get('/dia-phuong/:slug/kham-pha', MicrositeController.exploreList);

router.get('/dia-phuong/:slug/shop', MicrositeController.shopList);
router.get('/dia-phuong/:slug/shop/:shopId', MicrositeController.shopShow);
router.get('/dia-phuong/:slug/my-shops', MicrositeController.myShops);
router.post('/dia-phuong/:slug/api/shop/book', MicrositeController.bookShop);
router.post('/dia-phuong/:slug/api/shop/cancel', MicrositeController.cancelShopBooking);

router.get('/dia-phuong/:slug/cong-dong', MicrositeController.reviews);
router.post('/dia-phuong/:slug/api/reviews', upload.single('image'), MicrositeController.createReview);
router.post('/dia-phuong/:slug/api/reviews/like', MicrositeController.toggleReviewLike);
router.post('/dia-phuong/:slug/api/reviews/comment', MicrositeController.addReviewComment);
router.post('/dia-phuong/:slug/api/reviews/delete', MicrositeController.deleteReview);

router.post('/dia-phuong/:slug/api/spot/like', MicrositeController.toggleSpotLike);
router.post('/dia-phuong/:slug/api/spot/save', MicrositeController.toggleSpotSave);

router.get('/dia-phuong/:slug/hanh-trinh', MicrositeController.journeyHome);
router.get('/dia-phuong/:slug/onboarding', MicrositeController.onboarding);
router.get('/dia-phuong/:slug/hanh-trinh-cua-toi', MicrositeController.myJourney);
router.post('/dia-phuong/:slug/api/journey/generate', MicrositeController.generateJourney);
router.post('/dia-phuong/:slug/api/journey/add-spot', MicrositeController.addSpotToJourney);
router.post('/dia-phuong/:slug/api/journey/lock-toggle', MicrositeController.toggleJourneyLock);
router.post('/dia-phuong/:slug/api/journey/complete-stop', MicrositeController.toggleJourneyStop);
router.post('/dia-phuong/:slug/api/journey/delete', MicrositeController.deleteJourney);

router.get('/dia-phuong/:slug/su-kien/:eventId', MicrositeController.eventShow);
router.get('/dia-phuong/:slug/ban-do', MicrositeController.mapPage);
router.get('/dia-phuong/:slug/checkin', MicrositeController.checkinPage);
router.post('/dia-phuong/:slug/api/checkin', MicrositeController.checkinApi);
router.get('/dia-phuong/:slug/passport', MicrositeController.passportPage);

router.get('/dia-phuong/:slug/dang-nhap', MicrositeController.loginPage);
router.post('/dia-phuong/:slug/dang-nhap', MicrositeController.handleLogin);
router.get('/dia-phuong/:slug/dang-xuat', MicrositeController.logout);
router.get('/dia-phuong/:slug/ho-so', MicrositeController.profilePage);
router.get('/dia-phuong/:slug/ho-tro', MicrositeController.chatPage);
router.get('/dia-phuong/:slug/api/chat', MicrositeController.chatGetApi);
router.post('/dia-phuong/:slug/api/chat', MicrositeController.chatSendApi);
router.get('/dia-phuong/:slug/api/stats/realtime', MicrositeController.realtimeStatsApi);

router.get('/dia-phuong/:slug', MicrositeController.home);

router.get('/dia-phuong/:id', HomeController.localityDetail);
router.get('/ban-do', HomeController.mapPage);
router.get('/tin-tuc', HomeController.newsList);
router.get('/tin-tuc/:id', HomeController.newsDetail);
router.get('/danh-gia', HomeController.reviewsPage);
router.post('/api/reviews/submit', HomeController.submitReview);
router.get('/api/public-data', HomeController.publicData);

// Admin Authentication
router.get('/admin/login', AuthController.loginPage);
router.post('/admin/login', AuthController.handleLogin);
router.get('/admin/logout', AuthController.logout);

// Admin Protected Views
router.get('/admin', ensureAdmin, AdminController.dashboard);
router.get('/admin/settings', ensureAdmin, AdminController.settingsPage);
router.get('/admin/ocop', ensureAdmin, AdminController.ocopPage);
router.get('/admin/localities', ensureAdmin, AdminController.localitiesPage);
router.get('/admin/news', ensureAdmin, AdminController.newsPage);
router.get('/admin/reviews', ensureAdmin, AdminController.reviewsPage);
router.get('/admin/users', ensureAdmin, ensureSuperAdmin, AdminController.usersPage);

// Admin Protected APIs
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
