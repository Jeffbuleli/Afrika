import { normalizeCodPhone } from "@/lib/pawapay/phone";
import { toPawapayProviderId } from "@/lib/pawapay/momo-providers";

export type PawapayInitResponse = {
  depositId?: string;
  status: string;
  failureReason?: { failureCode?: string; failureMessage?: string };
};

export type PawapayStatusResponse = {
  depositId?: string;
  status: string;
  amount?: string;
  currency?: string;
  failureReason?: { failureCode?: string; failureMessage?: string };
  data?: PawapayStatusResponse | null;
};

function getBaseUrl() {
  const override = process.env.PAWAPAY_API_BASE_URL?.trim();
  if (override) return override.replace(/\/+$/, "");
  const env = process.env.PAWAPAY_ENV?.trim().toLowerCase();
  if (env === "sandbox" || env === "test") {
    return "https://api.sandbox.pawapay.io";
  }
  return "https://api.pawapay.io";
}

function getToken() {
  return process.env.PAWAPAY_API_TOKEN?.trim() || "";
}

export function isPawapayConfigured(): boolean {
  return Boolean(getToken());
}

export function formatPawapayAmount(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) throw new Error("invalid_amount");
  if (amount === 0) return "0";
  let s = amount.toFixed(3);
  if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
  return s;
}

function isAccepted(status: string | undefined) {
  const s = String(status ?? "").toUpperCase();
  return s === "ACCEPTED" || s === "DUPLICATE_IGNORED";
}

export function mapPawapayStatus(
  status: string | undefined,
): "COMPLETED" | "FAILED" | "PROCESSING" {
  const s = String(status ?? "").toUpperCase();
  if (s === "COMPLETED") return "COMPLETED";
  if (s === "FAILED" || s === "REJECTED") return "FAILED";
  return "PROCESSING";
}

export function unwrapDepositStatus(
  remote: PawapayStatusResponse | null | undefined,
): PawapayStatusResponse | null {
  if (!remote || typeof remote !== "object") return null;
  const top = String(remote.status ?? "").toUpperCase();
  if (top === "NOT_FOUND") return null;
  if (top === "FOUND" && remote.data) return remote.data;
  if (
    top === "COMPLETED" ||
    top === "FAILED" ||
    top === "REJECTED" ||
    top === "ACCEPTED" ||
    top === "SUBMITTED" ||
    top === "ENQUEUED" ||
    top === "PROCESSING" ||
    top === "DUPLICATE_IGNORED" ||
    remote.depositId
  ) {
    return remote;
  }
  if (remote.data) return remote.data;
  return remote;
}

function failureFromBody(json: unknown): string | null {
  if (!json || typeof json !== "object") return null;
  const o = json as Record<string, unknown>;
  const fr = o.failureReason;
  if (fr && typeof fr === "object") {
    const f = fr as Record<string, unknown>;
    const msg = f.failureMessage != null ? String(f.failureMessage).trim() : "";
    const code = f.failureCode != null ? String(f.failureCode).trim() : "";
    if (msg) return msg;
    if (code) return code;
  }
  if (o.errorMessage != null) return String(o.errorMessage).trim();
  if (o.errorCode != null) return String(o.errorCode).trim();
  if (Array.isArray(o.errors) && o.errors[0] && typeof o.errors[0] === "object") {
    const e = o.errors[0] as Record<string, unknown>;
    if (e.message) return String(e.message).trim();
    if (e.code) return String(e.code).trim();
  }
  const st = o.status != null ? String(o.status).trim() : "";
  if (st && !isAccepted(st)) return st;
  return null;
}

export function pawapayFailureMessage(
  payload: PawapayInitResponse | PawapayStatusResponse | null | undefined,
): string | null {
  return failureFromBody(payload);
}

async function pawapayFetch<T>(
  method: "GET" | "POST",
  path: string,
  body?: Record<string, unknown>,
): Promise<T> {
  const token = getToken();
  if (!token) throw new Error("pawapay_not_configured");
  const url = `${getBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`pawapay_invalid_json:${res.status}`);
  }
  if (!res.ok && (!json || typeof json !== "object")) {
    throw new Error(`pawapay_http_${res.status}`);
  }
  if (!res.ok && json && typeof json === "object") {
    const detail = failureFromBody(json);
    if (detail) throw new Error(`pawapay_api:${detail}`);
  }
  return json as T;
}

export async function pawapayDeposit(args: {
  depositId: string;
  amount: number;
  currency: "CDF" | "USD";
  phoneNumber: string;
  provider: string;
  customerMessage?: string;
}) {
  const response = await pawapayFetch<PawapayInitResponse>("POST", "/v2/deposits", {
    depositId: args.depositId,
    amount: formatPawapayAmount(args.amount),
    currency: args.currency,
    payer: {
      type: "MMO",
      accountDetails: {
        phoneNumber: normalizeCodPhone(args.phoneNumber),
        provider: toPawapayProviderId(args.provider),
      },
    },
    customerMessage: (args.customerMessage || "Africa Insight").slice(0, 22),
  });
  return { accepted: isAccepted(response.status), response };
}

export async function pawapayCheckDeposit(depositId: string) {
  try {
    return await pawapayFetch<PawapayStatusResponse>(
      "GET",
      `/v2/deposits/${encodeURIComponent(depositId)}`,
    );
  } catch {
    return null;
  }
}