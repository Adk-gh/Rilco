import { z } from 'zod';

/**
 * Name validation rules (whole system):
 *  - every name part's FIRST letter must be capitalized (Juan Dela Cruz)
 *  - NOT all caps (JUAN DELA CRUZ is rejected)
 *  - no digits anywhere
 *  - letters (incl. Filipino ñ + accents), spaces, hyphens, apostrophes, periods only
 *
 * Per-part rule: starts with one uppercase letter, the rest lowercase — with
 * legitimate exceptions built in:
 *   O'Brien / Santos-Dela Cruz / McDonald  (internal caps after ' - or none)
 *   Jr. / Sr. / G. / L.  (single-letter initials and suffix abbreviations)
 *   III / IV  (roman-numeral suffixes)
 */
const LOWER = 'a-zñäëïöüáéíóúàèìòùâêîôûç';
const UPPER = 'A-ZÑ';

// One name part: uppercase head, then lowercase body, then optional
// (optionally-separated) Capitalized segments. Trailing period allowed ("Jr.", "G.").
const nameWordRegex = new RegExp(
  `^[${UPPER}][${LOWER}]*(['\\-.]?[${UPPER}][${LOWER}]+)*\\.?$`
);

// Suffixes with no lowercase form that are still valid
const suffixRegex = /^(III|IV)$/;

// Allowed character set: letters (incl. ñ + accents), spaces, hyphens, apostrophes, periods
const charsetRegex = new RegExp(`^[${UPPER}${LOWER}][${UPPER}${LOWER}\\s'.-]*$`, 'u');

export const fullNameSchema = z
  .string({ required_error: 'Full name is required', invalid_type_error: 'Full name must be text' })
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

/** Optional name field: empty/undefined passes; a provided value must pass the rules */
export const optionalFullNameSchema = z.preprocess(
  (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
  z.union([fullNameSchema, z.undefined(), z.null()]).optional()
);
