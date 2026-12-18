/** Lỗi Supabase (tiếng Anh) → khóa thông báo tiếng Việt `account.err_*`. */
export type AuthErrorKey = "credentials" | "exists" | "unconfirmed" | "rate" | "network" | "weak" | "email" | "other";

const RULES: [RegExp, AuthErrorKey][] = [
  [/invalid login credentials/i, "credentials"],
  [/already (been )?registered|user already exists/i, "exists"],
  [/email not confirmed/i, "unconfirmed"],
  [/rate limit|too many|security purposes/i, "rate"],
  [/failed to fetch|networkerror|network request|load failed/i, "network"],
  [/password should|weak password|password is too/i, "weak"],
  [/invalid.*email|unable to validate email|email address .*invalid/i, "email"],
];

export function authErrorKey(message: string): AuthErrorKey {
  return RULES.find(([re]) => re.test(message))?.[1] ?? "other";
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_MIN = 6;
