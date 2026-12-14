const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '..', '..', 'public', 'uploads', 'media');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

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
  if (file.mimetype && file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Chỉ hỗ trợ tải lên tệp hình ảnh (JPG, PNG, WebP, SVG).'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 15 * 1024 * 1024 }
});

const videoFileFilter = (_req, file, cb) => {
  if (file.mimetype && (file.mimetype.startsWith('video/') || file.mimetype.startsWith('image/'))) {
    cb(null, true);
  } else {
    cb(new Error('Chỉ hỗ trợ tải lên video (MP4, WebM, MOV) hoặc hình ảnh.'), false);
  }
};

upload.uploadMedia = multer({
  storage,
  fileFilter: videoFileFilter,
  limits: { fileSize: 60 * 1024 * 1024 }
});

module.exports = upload;
