import { timingSafeEqual } from "node:crypto";
import { mapPawapayStatus } from "@/lib/pawapay/client";

const PAWAPAY_CALLBACK_IPS = [
  "18.192.208.15",
  "18.195.113.136",
  "3.72.212.107",
  "54.73.125.42",
  "54.155.38.214",
  "54.73.130.113",
  "3.64.89.224",
] as const;

function callbackIps(): string[] {
  const raw = process.env.PAWAPAY_CALLBACK_IPS?.trim();
  if (raw) {
    return raw
      .split(/[,\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (process.env.NODE_ENV === "production") return [...PAWAPAY_CALLBACK_IPS];
  return [];
}

export function assertPawapayCallbackAuth(req: Request): void {
  const secret = process.env.PAWAPAY_CALLBACK_SECRET?.trim();
  if (secret) {
    const hdr =
      req.headers.get("x-pawapay-callback-secret")?.trim() ||
      req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
    if (!hdr || hdr.length !== secret.length) {
      throw new Error("callback_secret_denied");
    }
    if (!timingSafeEqual(Buffer.from(hdr), Buffer.from(secret))) {
      throw new Error("callback_secret_denied");
    }
  }

  const allowed = callbackIps();
  if (allowed.length === 0) return;
  const cf = req.headers.get("cf-connecting-ip")?.trim();
  const real = req.headers.get("x-real-ip")?.trim();
  const xff = req.headers.get("x-forwarded-for")?.split(",").pop()?.trim();
  const ip = cf || real || xff || "";
  if (!ip || !allowed.includes(ip)) {
    throw new Error("callback_ip_denied");
  }
}

export type SupportMomoCallback = {
  depositId: string;
  status: "COMPLETED" | "FAILED" | "PROCESSING";
};

export function parseSupportMomoDepositCallback(
  req: Request,
  body: Record<string, unknown>,
): SupportMomoCallback {
  assertPawapayCallbackAuth(req);
  const depositId = body.depositId != null ? String(body.depositId).trim() : "";
  if (!depositId) throw new Error("missing_deposit_id");
  const status = mapPawapayStatus(
    body.status != null ? String(body.status) : undefined,
  );
  return { depositId, status };
}