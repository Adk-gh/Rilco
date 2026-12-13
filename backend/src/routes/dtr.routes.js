import express from 'express';
import multer from 'multer';
import { dtrController } from '../controllers/dtr.controller.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = express.Router();

// Configure multer for memory storage (we'll upload to Supabase Storage)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 1024 * 1024, // 1 MB
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'image/jpeg') {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG images are allowed'), false);
    }
  },
});

// All DTR routes require authentication
router.use(authenticate);

// POST /api/dtr/punches - Create a punch with selfie photo
router.post('/punches', upload.single('photo'), dtrController.createPunch);

// GET /api/dtr/punches - Get current user's punches for a date
router.get('/punches', dtrController.getPunches);

// Admin/Supervisor review endpoints
router.get('/punches/review', requireRole('Admin', 'Supervisor'), dtrController.getPunchesForReview);
router.patch('/punches/:id/review', requireRole('Admin', 'Supervisor'), dtrController.reviewPunch);

export default router;