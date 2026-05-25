// Shared validation utilities — no external dependencies required.

// ── Australian Phone ──────────────────────────────────────────────────
// Accepts: +61xxxxxxxxx, +61 xxx xxx xxx, 04xxxxxxxx, 0x xxxx xxxx, 0x-xxxx-xxxx
const AU_PHONE_RE = /^(\+61[\s-]?)?(0?[2-578])[\s-]?\d{4}[\s-]?\d{4}$/;

export function validateAustralianPhone(value: string): string | null {
  if (!value.trim()) return null;
  if (!AU_PHONE_RE.test(value.trim())) {
    return 'Enter a valid Australian phone number (e.g. 0412 345 678 or +61 412 345 678).';
  }
  return null;
}

// ── Email ─────────────────────────────────────────────────────────────
const EMAIL_RE = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;

export function validateEmail(value: string): string | null {
  if (!value.trim()) return 'Email is required.';
  if (!EMAIL_RE.test(value.trim())) return 'Enter a valid email address.';
  return null;
}

// ── Required ──────────────────────────────────────────────────────────
export function validateRequired(value: string, label: string): string | null {
  if (!value || !value.trim()) return `${label} is required.`;
  return null;
}

// ── Max length ────────────────────────────────────────────────────────
export function validateMaxLength(value: string, max: number, label: string): string | null {
  if (value && value.length > max) {
    return `${label} cannot exceed ${max} characters.`;
  }
  return null;
}

// ── Password complexity ───────────────────────────────────────────────
export interface PasswordStrength {
  length: boolean;
  uppercase: boolean;
  lowercase: boolean;
  digit: boolean;
}

export function checkPasswordStrength(password: string): PasswordStrength {
  return {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    digit: /\d/.test(password),
  };
}

export function isPasswordStrong(password: string): boolean {
  const s = checkPasswordStrength(password);
  return s.length && s.uppercase && s.lowercase && s.digit;
}

// ── Date (not in past) ────────────────────────────────────────────────
export function validateFutureDate(value: string, label: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (isNaN(d.getTime())) return `${label} must be a valid date.`;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (d < today) return `${label} cannot be in the past.`;
  return null;
}

// ── Trim helper ───────────────────────────────────────────────────────
export function trimFormData<T extends Record<string, unknown>>(data: T): T {
  const out = { ...data };
  for (const key of Object.keys(out)) {
    if (typeof out[key] === 'string') {
      (out as Record<string, unknown>)[key] = (out[key] as string).trim();
    }
  }
  return out;
}
