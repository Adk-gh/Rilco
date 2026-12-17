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

// GET /api/dtr/punches/active - Get current user's active shift punches (across dates)
router.get('/punches/active', dtrController.getActiveShiftPunches);

// Admin/Supervisor review endpoints
router.get('/punches/review', requireRole('Admin', 'Supervisor'), dtrController.getPunchesForReview);
router.patch('/punches/:id/review', requireRole('Admin', 'Supervisor'), dtrController.reviewPunch);

// Admin override: close an employee's open (stale) shift by inserting a TIME OUT
router.post('/punches/close-shift', requireRole('Admin', 'Supervisor'), dtrController.closeShift);

// Admin edit of an existing punch's time/label (audited in dtr_edit_log)
router.patch('/punches/:id/edit', requireRole('Admin'), dtrController.editPunch);
router.get('/punches/edits', requireRole('Admin'), dtrController.getEditLog);

// Get sites for current user's role (for geofencing)
router.get('/sites', dtrController.getSites);

export default router;