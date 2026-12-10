/**
 * Admin login payload hygiene — blocks scripted probes before DB work.
 */

const EMAIL_RE =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

const PROBE_RE =
  /(?:'\s*or\s*'|"\s*or\s*"|;\s*drop\s|union\s+select|\/\*|\*\/|<script|javascript:|\[object\s)/i;

export type ParsedLoginBody = {
  email: string;
  password: string;
  csrfToken: string;
  honeypot: string;
};

export function parseLoginBody(body: unknown): ParsedLoginBody | null {
  if (!body || typeof body !== "object") return null;
  const o = body as Record<string, unknown>;
  const email =
    typeof o.email === "string"
      ? o.email
      : o.email != null
        ? String(o.email)
        : "";
  const password = typeof o.password === "string" ? o.password : "";
  const csrfToken =
    typeof o.csrfToken === "string" ? o.csrfToken : String(o.csrfToken ?? "");
  const honeypot =
    typeof o._hp === "string"
      ? o._hp
      : typeof o.company === "string"
        ? o.company
        : "";
  return {
    email: email.toLowerCase().trim(),
    password,
    csrfToken,
    honeypot,
  };
}

export function isPlausibleLoginEmail(email: string): boolean {
  if (!email || email.length > 254) return false;
  if (!EMAIL_RE.test(email)) return false;
  if (PROBE_RE.test(email)) return false;
  if (email.includes("..") || email.includes("@.") || email.includes(".@")) {
    return false;
  }
  return true;
}

export function isLoginProbe(email: string, honeypotFilled: boolean): boolean {
  if (honeypotFilled) return true;
  if (!email) return false;
  return PROBE_RE.test(email) || !EMAIL_RE.test(email);
}

/** Production: only attempt bcrypt when email domain matches (bots guess @africa-insight.org). */
export function isAllowedAdminEmailDomain(email: string): boolean {
  const domain = process.env.ADMIN_LOGIN_EMAIL_DOMAIN?.toLowerCase().trim();
  if (!domain) return true;
  if (process.env.NODE_ENV !== "production") return true;
  return email.endsWith(`@${domain}`);
}

/** Safe label for admin auth logs (no SQLi garbage in the UI). */
export function sanitizeAuthLogEmail(email: string, probe: boolean): string {
  if (probe || !isPlausibleLoginEmail(email)) {
    return "[tentative automatisée]";
  }
  if (!isAllowedAdminEmailDomain(email)) {
    return "[domaine non autorisé]";
  }
  return email.slice(0, 200);
}