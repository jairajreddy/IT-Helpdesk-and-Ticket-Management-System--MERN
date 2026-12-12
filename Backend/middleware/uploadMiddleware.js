const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const allowed = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'application/pdf': ['.pdf']
};

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    const safeName = crypto.randomBytes(18).toString('hex');
    cb(null, `${Date.now()}-${safeName}${path.extname(file.originalname).toLowerCase()}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 3 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed[file.mimetype] || !allowed[file.mimetype].includes(ext)) {
      const error = new Error('Only JPG, JPEG, PNG, and PDF attachments are allowed');
      error.statusCode = 400;
      return cb(error);
    }
    cb(null, true);
  }
});

const validateFileSignature = (file) => {
  const fd = fs.openSync(file.path, 'r');
  const header = Buffer.alloc(12);
  fs.readSync(fd, header, 0, header.length, 0);
  fs.closeSync(fd);

  const isPng = header.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  const isJpeg = header[0] === 255 && header[1] === 216 && header[2] === 255;
  const isPdf = header.subarray(0, 4).toString() === '%PDF';

  if (file.mimetype === 'image/png') return isPng;
  if (file.mimetype === 'image/jpeg') return isJpeg;
  if (file.mimetype === 'application/pdf') return isPdf;
  return false;
};

module.exports = upload;
module.exports.validateFileSignature = validateFileSignature;
