import express from 'express';
import { authController } from '../controllers/auth.controller.js';
import { registerSchema, validate } from '../validators/employee.validator.js';

const router = express.Router();

// POST /api/auth/register - Register new user
router.post('/register', validate(registerSchema), authController.register);

// POST /api/auth/login - Login user
router.post('/login', authController.login);

// POST /api/auth/logout - Logout user
router.post('/logout', authController.logout);

// GET /api/auth/me - Get current user
router.get('/me', authController.getCurrentUser);

// POST /api/auth/refresh - Refresh token
router.post('/refresh', authController.refreshToken);

export default router;