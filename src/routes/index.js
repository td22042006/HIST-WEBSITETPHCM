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

// Locality Microsite Engine (/dia-phuong/:slug/...)
router.get('/dia-phuong/:slug/kham-pha/:spotSlug', MicrositeController.exploreShow);
router.get('/dia-phuong/:slug/kham-pha', MicrositeController.exploreList);
router.get('/dia-phuong/:slug/cong-dong', MicrositeController.reviews);
router.post('/dia-phuong/:slug/api/reviews', MicrositeController.submitReview);
router.get('/dia-phuong/:slug/ban-do', MicrositeController.mapPage);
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
