import { z } from 'zod';
import { fullNameSchema, optionalFullNameSchema } from './name.validator.js';

/**
 * Zod validation for the whole employee/user system.
 * Name rules live in name.validator.js (first-letter-capitalized, not ALL CAPS, no digits)
 * and are applied to every field that carries a person's name.
 */

const emailSchema = z.string().trim().toLowerCase().email('Enter a valid email address');

const phoneSchema = z
  .string()
  .trim()
  .regex(
    /^(\+?\d{0,3}[\s-]?)?\(?\d{2,4}\)?[\s-]?\d{3}[\s-]?\d{4}$/,
    'Enter a valid phone number (e.g. +63 917 123 4567)'
  )
  .optional()
  .or(z.literal(''));

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password needs an uppercase letter')
  .regex(/[a-z]/, 'Password needs a lowercase letter')
  .regex(/\d/, 'Password needs a number');

const objectIdSchema = z.string().uuid('Invalid id format');

/**
 * POST /api/employees — creation payload.
 * Email/password/employee_id are optional here: the controller decides per mode
 * (Worker vs Employee) — workers get synthetic credentials and auto-assigned IDs.
 */
export const createEmployeeSchema = z
  .object({
    employee_id: z
      .string()
      .trim()
      .max(20, 'Employee ID is too long')
      .regex(/^[A-Za-z0-9-]*$/, 'Employee ID may only contain letters, numbers and dashes')
      .optional()
      .or(z.literal('')),
    full_name: fullNameSchema,
    email: emailSchema.optional().or(z.literal('')),
    password: passwordSchema.optional().or(z.literal('')),
    phone: phoneSchema,
    department: z.string().trim().max(60).optional().or(z.literal('')),
    position: z.string().trim().max(60).optional().or(z.literal('')),
    site: z.string().trim().max(100).optional().or(z.literal('')),
    role_id: objectIdSchema,
    project_id: objectIdSchema.optional().nullable().or(z.literal('')),
    // Multi-assignment (preferred) + legacy single id (still accepted)
    assigned_safety_officer_ids: z.array(objectIdSchema).optional(),
    assigned_safety_officer_id: objectIdSchema.optional().nullable(),
    employment_type: z.enum(['Regular', 'Casual', 'Contract', 'Part-time']),
    status: z.enum(['active', 'inactive', 'on_leave']).default('active'),
    date_hired: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date hired must be YYYY-MM-DD')
      .optional()
      .or(z.literal('')),
  })
  .strict();

/** PUT /api/employees/:id — partial; empty password means "keep current" */
export const updateEmployeeSchema = createEmployeeSchema
  .partial()
  .extend({ password: z.string().max(128).optional().or(z.literal('')) })
  .strict();

/** POST /api/auth/register — self-registration */
export const registerSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    full_name: fullNameSchema,
  })
  .strict();

/** PUT /api/users/:id — profile updates (own profile) */
export const updateUserSchema = z
  .object({
    full_name: optionalFullNameSchema,
    email: emailSchema.optional(),
    phone: phoneSchema,
    avatar_url: z.string().url().optional().nullable(),
  })
  .strict();

/**
 * Express middleware: validate req.body against a zod schema.
 * On failure responds 400 with the first user-friendly message.
 */
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue.path.join('.');
    return res.status(400).json({
      error: {
        message: field ? `${field}: ${issue.message}` : issue.message,
        issues: result.error.issues.map((i) => ({
          field: i.path.join('.'),
          message: i.message,
        })),
      },
    });
  }
  req.body = result.data;
  next();
};
