const multer = require('multer');
const path = require('path');
const fs = require('fs');
const config = require('../config/env');
const cloudSync = require('../core/cloudSync');

const uploadDir = config.uploadDir
  ? path.resolve(config.uploadDir)
  : (config.dataDir
    ? path.join(path.resolve(config.dataDir), 'uploads')
    : path.join(__dirname, '..', '..', 'public', 'uploads', 'media'));
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg', '.avif', '.bmp', '.ico']);
const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.m4v', '.ogg']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '.jpg').toLowerCase() || '.jpg';
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `media-${unique}${ext}`);
  }
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if ((file.mimetype && file.mimetype.startsWith('image/')) || IMAGE_EXTS.has(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Chỉ hỗ trợ tải lên tệp hình ảnh (JPG, PNG, WebP, GIF, AVIF, SVG).'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 20 * 1024 * 1024 }
});

const videoFileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (
    (file.mimetype && (file.mimetype.startsWith('video/') || file.mimetype.startsWith('image/'))) ||
    VIDEO_EXTS.has(ext) ||
    IMAGE_EXTS.has(ext)
  ) {
    cb(null, true);
  } else {
    cb(new Error('Chỉ hỗ trợ tải lên video (MP4, WebM, MOV) hoặc hình ảnh (JPG, PNG, WebP).'), false);
  }
};

upload.uploadMedia = multer({
  storage,
  fileFilter: videoFileFilter,
  limits: { fileSize: 80 * 1024 * 1024 }
});

upload.persistUploadedFile = async function persistUploadedFile(file) {
  if (!file) return '';
  if (cloudSync.isConfigured()) {
    const result = await cloudSync.uploadMediaFile(file);
    return result.url;
  }
  return `/uploads/media/${file.filename}`;
};

upload.uploadDir = uploadDir;

module.exports = upload;
