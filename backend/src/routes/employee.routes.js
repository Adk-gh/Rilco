import express from 'express';
import { employeeController } from '../controllers/employee.controller.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { createEmployeeSchema, updateEmployeeSchema, validate } from '../validators/employee.validator.js';

const router = express.Router();

// All employee routes require authentication
router.use(authenticate);

// GET /api/employees - Get all employees (Admin only)
router.get('/', requireRole('Admin'), employeeController.getAllEmployees);

// GET /api/employees/roles - Get all roles (All authenticated users)
router.get('/roles', employeeController.getRoles);

// NOTE: single-segment literal routes MUST stay above GET /:id
// GET /api/employees/next-id?prefix=EMP|WRK - next auto-assigned ID (Admin only)
router.get('/next-id', requireRole('Admin'), employeeController.getNextId);

// GET /api/employees/safety/workers - workers roster (Admin gets all, Safety Officer gets assigned)
router.get('/safety/workers', requireRole('Admin', 'Safety Officer'), employeeController.getSafetyWorkers);

// Admin-only: Get timesheet export
router.get('/admin/export', requireRole('Admin'), employeeController.exportTimesheet);

// GET /api/employees/:id - Get employee by ID (Admin only)
router.get('/:id', requireRole('Admin'), employeeController.getEmployeeById);

// POST /api/employees - Create employee (Admin only)
router.post('/', requireRole('Admin'), validate(createEmployeeSchema), employeeController.createEmployee);

// PUT /api/employees/:id - Update employee (Admin only)
router.put('/:id', requireRole('Admin'), validate(updateEmployeeSchema), employeeController.updateEmployee);

// DELETE /api/employees/:id - Delete employee (Admin only)
router.delete('/:id', requireRole('Admin'), employeeController.deleteEmployee);

export default router;