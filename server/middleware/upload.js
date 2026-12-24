import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDir = path.join(__dirname, '../uploads/screenshots');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const MIME_EXT_MAP = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
};

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase() || MIME_EXT_MAP[file.mimetype] || '.jpg';
    const uniqueName = `ss-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}${ext}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedExt = /jpeg|jpg|png|webp|gif|jfif|avif/;
  const allowedMime = /^image\/(jpeg|jpg|pjpeg|png|webp|gif|avif)$/;
  const rawExt = path.extname(file.originalname).toLowerCase();
  const extOk = !rawExt || allowedExt.test(rawExt);
  const mimeOk = allowedMime.test((file.mimetype || '').toLowerCase());

  if (extOk && mimeOk) {
    cb(null, true);
  } else {
    cb(new Error('Only images (.jpg, .jpeg, .png, .webp, .gif, .avif) are allowed'));
  }
};

export const uploadScreenshot = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter,
});
