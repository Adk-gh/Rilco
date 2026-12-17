import { z } from 'zod';

/**
 * Zod validation for the whole employee/user system (mirrors
 * backend/src/validators/employee.validator.js so client and server enforce
 * identical rules).
 *
 * Name rules:
 *  - every name part's FIRST letter capitalized (Juan Dela Cruz)
 *  - NOT all caps (JUAN DELA CRUZ rejected)
 *  - no digits
 *  - letters (incl. ñ + accents), spaces, hyphens, apostrophes, periods only
 *  - legit exceptions: O'Brien, McDonald, Jr./Sr./single-letter initials, III/IV
 */

const LOWER = 'a-zñäëïöüáéíóúàèìòùâêîôûç';
const UPPER = 'A-ZÑ';

const nameWordRegex = new RegExp(
  `^[${UPPER}][${LOWER}]*(['\\-.]?[${UPPER}][${LOWER}]+)*\\.?$`
);
const suffixRegex = /^(III|IV)$/;
const charsetRegex = new RegExp(`^[${UPPER}${LOWER}][${UPPER}${LOWER}\\s'.-]*$`, 'u');

export const fullNameSchema = z
  .string()
  .trim()
  .min(2, 'Full name is too short')
  .max(80, 'Full name is too long (max 80 characters)')
  .refine((v) => !/\d/.test(v), 'Name cannot contain numbers')
  .refine((v) => charsetRegex.test(v), {
    message: 'Name may only contain letters, spaces, hyphens, apostrophes and periods',
  })
  .refine(
    (v) => !v.split(/\s+/).every((w) => w !== w.toLowerCase() && w === w.toUpperCase()),
    { message: 'Name cannot be ALL CAPS — capitalize only the first letter of each name' }
  )
  .refine(
    (v) =>
      v
        .split(/\s+/)
        .filter(Boolean)
        .every((w) => {
          const bare = w.replace(/[.,]+$/, '');
          return suffixRegex.test(bare) || nameWordRegex.test(bare);
        }),
    {
      message:
        'Capitalize the first letter of every name part (e.g. "Juan Dela Cruz") — the rest must be lowercase',
    }
  );

export const emailSchema = z.string().trim().toLowerCase().email('Enter a valid email address');

export const phoneSchema = z
  .string()
  .trim()
  .regex(
    /^(\+?\d{0,3}[\s-]?)?\(?\d{2,4}\)?[\s-]?\d{3}[\s-]?\d{4}$/,
    'Enter a valid phone number (e.g. +63 917 123 4567)'
  )
  .optional()
  .or(z.literal(''));

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password needs an uppercase letter')
  .regex(/[a-z]/, 'Password needs a lowercase letter')
  .regex(/\d/, 'Password needs a number');

/** Full add-employee form payload */
export const employeeFormSchema = z.object({
  employee_id: z
    .string()
    .trim()
    .min(1, 'Employee ID is required')
    .max(20, 'Employee ID is too long')
    .regex(/^[A-Za-z0-9-]+$/, 'Employee ID may only contain letters, numbers and dashes'),
  full_name: fullNameSchema,
  email: emailSchema,
  phone: phoneSchema,
  department: z.string().optional(),
  position: z.string().trim().max(60).optional().or(z.literal('')),
  site: z.string().trim().max(100).optional().or(z.literal('')),
  role_id: z.string().uuid('Select a role'),
  project_id: z.string().uuid('Select a project').optional().or(z.literal('')),
  employment_type: z.enum(['Regular', 'Casual', 'Contract', 'Part-time']),
  status: z.enum(['active', 'inactive', 'on_leave']),
  date_hired: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date hired must be YYYY-MM-DD')
    .optional()
    .or(z.literal('')),
});

/**
 * Add-worker form payload — workers never sign in, so email/password are not
 * required; instead the worker MUST be assigned to at least one safety officer
 * who will record their DTR. The ID is auto-assigned by the server (WRK-######).
 */
export const workerFormSchema = z.object({
  employee_id: z.literal('').or(z.string().trim().max(20)), // auto-assigned server-side
  full_name: fullNameSchema,
  email: z.literal('').or(z.string().trim()),
  phone: phoneSchema,
  department: z.string().optional(),
  position: z.string().trim().max(60).optional().or(z.literal('')),
  site: z.string().trim().max(100).optional().or(z.literal('')),
  role_id: z.string().uuid('Select a role'),
  project_id: z.string().uuid('Select a project').optional().or(z.literal('')),
  assigned_safety_officer_ids: z
    .array(z.string().uuid('Invalid safety officer selection'))
    .min(1, 'Select at least one safety officer'),
  employment_type: z.enum(['Regular', 'Casual', 'Contract', 'Part-time']),
  status: z.enum(['active', 'inactive', 'on_leave']),
  date_hired: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date hired must be YYYY-MM-DD')
    .optional()
    .or(z.literal('')),
});

/** Registration form (name + email + password + confirm) */
export const registerFormSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    full_name: fullNameSchema,
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

/** Extracts a flat { field: message } map from a zod error for form display */
export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join('.') || '_';
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
