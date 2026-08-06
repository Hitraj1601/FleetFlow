import multer from 'multer';
import path from 'path';
import fs from 'fs';

const uploadsDir = path.join(process.cwd(), 'uploads');

const buckets = ['profile-images', 'driver-documents', 'vehicle-documents', 'maintenance-files'];
buckets.forEach(bucket => {
  const dir = path.join(uploadsDir, bucket);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let bucket = 'profile-images';
    if (req.baseUrl.includes('drivers')) {
      bucket = 'driver-documents';
    } else if (req.baseUrl.includes('vehicles')) {
      bucket = 'vehicle-documents';
    } else if (req.baseUrl.includes('maintenance')) {
      bucket = 'maintenance-files';
    }
    const dest = path.join(uploadsDir, bucket);
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const name = `${file.fieldname}-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, name);
  }
});

export const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

export const getFileUrl = (req, filename, bucket) => {
  const host = req.get('host') || 'localhost:5000';
  const protocol = req.protocol || 'http';
  return `${protocol}://${host}/uploads/${bucket}/${filename}`;
};
