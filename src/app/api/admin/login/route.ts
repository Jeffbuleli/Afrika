import { NextResponse } from "next/server";
import { createSession, verifyAdminCredentials } from "@/lib/auth";
import { recordAdminAuth } from "@/lib/analytics";
import { getClientIp, isBotUserAgent } from "@/lib/client-info";
import { assertLoginCsrf, clearLoginCsrf } from "@/lib/csrf";
import {
  isAllowedAdminEmailDomain,
  isLoginProbe,
  isPlausibleLoginEmail,
  parseLoginBody,
  sanitizeAuthLogEmail,
} from "@/lib/login-input";
import {
  clearLoginFailures,
  getLoginLockStatus,
  loginFailureDelayMs,
  recordLoginFailure,
  recordLoginProbe,
  sleep,
} from "@/lib/login-guard";
import { assertRateLimit, RateLimitError } from "@/lib/rate-limit";

const JSON_HEADERS = { "X-Robots-Tag": "noindex, nofollow" } as const;

async function failLogin(
  request: Request,
  ip: string,
  email: string,
  probe: boolean,
): Promise<NextResponse> {
  if (probe) {
    recordLoginProbe(ip, email);
  } else {
    recordLoginFailure(ip, email);
  }
  await sleep(loginFailureDelayMs(ip));
  try {
    await recordAdminAuth({
      request,
      email: sanitizeAuthLogEmail(email, probe),
      event: "login_failure",
    });
  } catch (err) {
    console.error("auth log failed", err);
  }
  return NextResponse.json(
    { error: "Identifiants invalides." },
    { status: 401, headers: JSON_HEADERS },
  );
}

export async function POST(request: Request) {
  const ip = getClientIp(request) || "unknown";
  const ua = request.headers.get("user-agent");

  try {
    assertRateLimit(`login:${ip}`, 5, 15 * 60 * 1000);
  } catch (err) {
    if (err instanceof RateLimitError) {
      return NextResponse.json(
        { error: "Trop de tentatives. Réessayez plus tard." },
        {
          status: 429,
          headers: {
            "Retry-After": String(err.retryAfterSec),
            ...JSON_HEADERS,
          },
        },
      );
    }
    throw err;
  }

  const body = await request.json().catch(() => null);
  const parsed = parseLoginBody(body);
  if (!parsed) {
    return NextResponse.json(
      { error: "Requête invalide." },
      { status: 400, headers: JSON_HEADERS },
    );
  }

  const { email, password, csrfToken, honeypot } = parsed;
  const probe =
    isLoginProbe(email, honeypot.length > 0) ||
    !isPlausibleLoginEmail(email) ||
    isBotUserAgent(ua);

  const csrfOk = await assertLoginCsrf(csrfToken);
  if (!csrfOk) {
    return NextResponse.json(
      { error: "Session de connexion expirée. Rechargez la page." },
      { status: 403, headers: JSON_HEADERS },
    );
  }

  const lock = getLoginLockStatus(ip, email || "unknown");
  if (lock.locked) {
    return NextResponse.json(
      { error: "Compte temporairement verrouillé. Réessayez plus tard." },
      {
        status: 429,
        headers: {
          "Retry-After": String(lock.retryAfterSec),
          ...JSON_HEADERS,
        },
      },
    );
  }

  if (!email || !password) {
    return NextResponse.json(
      { error: "Email et mot de passe requis." },
      { status: 400, headers: JSON_HEADERS },
    );
  }

  if (probe || !isAllowedAdminEmailDomain(email)) {
    return failLogin(request, ip, email, true);
  }

  const admin = await verifyAdminCredentials(email, password);
  if (!admin) {
    return failLogin(request, ip, email, false);
  }

  clearLoginFailures(ip, email);
  await clearLoginCsrf();
  await createSession(admin);
  try {
    await recordAdminAuth({
      request,
      email: admin.email,
      event: "login_success",
    });
  } catch (err) {
    console.error("auth log failed", err);
  }
  return NextResponse.json({ ok: true }, { headers: JSON_HEADERS });
}