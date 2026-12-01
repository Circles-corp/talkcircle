const INVITE_PATTERN = /^[A-Z0-9]{6,32}$/;
const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL_LENGTH = 254;
const MAX_NAME_LENGTH = 50;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72;

export function normalizeInvite(value: string): string {
  return value.trim().toUpperCase();
}

export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase();
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function checkInvite(value: string, isRequired: boolean): string | null {
  const code = normalizeInvite(value);
  if (code === "") {
    return isRequired ? "Enter your invite code" : null;
  }
  if (!INVITE_PATTERN.test(code)) {
    return "Invite codes are 6-32 letters and numbers";
  }
  return null;
}

export function checkDisplayName(value: string): string | null {
  const name = value.trim();
  if (name === "") {
    return "Add the name people will see";
  }
  if (name.length > MAX_NAME_LENGTH) {
    return `Keep it under ${String(MAX_NAME_LENGTH)} characters`;
  }
  return null;
}

export function checkUsername(value: string): string | null {
  if (!USERNAME_PATTERN.test(normalizeUsername(value))) {
    return "Username must be 3-20 characters; letters, numbers or _";
  }
  return null;
}

export function checkEmail(value: string): string | null {
  const email = normalizeEmail(value);
  if (email === "") {
    return "Enter your email";
  }
  if (email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) {
    return "Enter a valid email, like name@example.com";
  }
  return null;
}

export function checkNewPassword(value: string): string | null {
  if (value.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${String(MIN_PASSWORD_LENGTH)} characters`;
  }
  if (new TextEncoder().encode(value).length > MAX_PASSWORD_BYTES) {
    return "Password is too long";
  }
  return null;
}

export function checkLoginPassword(value: string): string | null {
  if (value === "") {
    return "Enter your password";
  }
  return null;
}
