import express from 'express';
import { employeeController } from '../controllers/employee.controller.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = express.Router();

// All employee routes require authentication
router.use(authenticate);

// GET /api/employees - Get all employees (Admin only)
router.get('/', requireRole('Admin'), employeeController.getAllEmployees);

// GET /api/employees/roles - Get all roles (All authenticated users)
router.get('/roles', employeeController.getRoles);

// GET /api/employees/:id - Get employee by ID (Admin only)
router.get('/:id', requireRole('Admin'), employeeController.getEmployeeById);

// POST /api/employees - Create employee (Admin only)
router.post('/', requireRole('Admin'), employeeController.createEmployee);

// PUT /api/employees/:id - Update employee (Admin only)
router.put('/:id', requireRole('Admin'), employeeController.updateEmployee);

// DELETE /api/employees/:id - Delete employee (Admin only)
router.delete('/:id', requireRole('Admin'), employeeController.deleteEmployee);

// Admin-only: Get timesheet export
router.get('/admin/export', requireRole('Admin'), employeeController.exportTimesheet);
// Admin/Safety: Get all workers for safety dashboard
router.get('/safety/workers', requireRole('Admin', 'Safety Officer'), employeeController.getSafetyWorkers);

export default router;