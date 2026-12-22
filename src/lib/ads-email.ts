import { AD_DURATIONS, type AdDuration } from "@/lib/ads-rates";
import { zoneSummary, type AdInquiryRow } from "@/lib/ads-inquiry";
import { siteUrl } from "@/lib/site";

const STAFF_TO = (
  process.env.ADS_NOTIFY_TO ||
  "info@africa-insight.org,hi@mcbuleli.org"
)
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);

const CONTACT_EMAIL = "info@africa-insight.org";

function fromAddress() {
  return (
    process.env.ADS_NOTIFY_FROM?.trim() ||
    "Africa Insight <info@africa-insight.org>"
  );
}

function canSend() {
  if (!process.env.RESEND_API_KEY?.trim()) return false;
  if (process.env.NODE_ENV === "production") return true;
  const allow = (process.env.RESEND_ALLOW_SEND ?? "").trim().toLowerCase();
  return allow === "1" || allow === "true" || allow === "yes";
}

function durationLabel(duration: AdDuration, locale: "fr" | "en") {
  const row = AD_DURATIONS.find((item) => item.id === duration);
  if (!row) return duration;
  return locale === "en" ? row.en : row.fr;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function logoUrl() {
  return `${siteUrl()}/logo-africa-insight-mark.png`;
}

function signatureText() {
  return ["", "—", "Jeff Buleli", "Manager", "Africa Insight", CONTACT_EMAIL, siteUrl()].join(
    "\n",
  );
}

function layout(input: {
  locale: "fr" | "en";
  preheader: string;
  kicker: string;
  title: string;
  intro: string;
  rows: Array<[string, string]>;
  note: string;
}) {
  const fr = input.locale === "fr";
  const rows = input.rows
    .map(
      ([label, value], index) => `
        <tr>
          <td style="padding:12px 14px;${index === 0 ? "" : "border-top:1px solid #ebe6db;"}color:#6b6258;font-size:12px;letter-spacing:0.04em;text-transform:uppercase;width:38%;vertical-align:top;font-family:Arial,Helvetica,sans-serif;">${escapeHtml(label)}</td>
          <td style="padding:12px 14px;${index === 0 ? "" : "border-top:1px solid #ebe6db;"}color:#1a2b48;font-size:14px;font-weight:600;vertical-align:top;font-family:Arial,Helvetica,sans-serif;">${escapeHtml(value)}</td>
        </tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="${input.locale}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <title>${escapeHtml(input.title)}</title>
</head>
<body style="margin:0;padding:0;background:#f7f4ee;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(input.preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f7f4ee;padding:28px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:16px;border:1px solid #d4c8b5;overflow:hidden;">
          <tr>
            <td style="padding:22px 28px 16px;border-bottom:3px solid #1a2b48;background:#f7f4ee;">
              <img src="${escapeHtml(logoUrl())}" width="168" height="65" alt="Africa Insight" style="display:block;border:0;height:52px;width:auto;max-width:200px;" />
              <p style="margin:10px 0 0;font-size:12px;color:#9a4b2f;font-style:italic;">${
                fr
                  ? "L’Afrique expliquée — pas seulement racontée."
                  : "Africa explained — not just reported."
              }</p>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 28px 8px;">
              <p style="margin:0 0 8px;color:#9a4b2f;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;font-family:Arial,Helvetica,sans-serif;">${escapeHtml(input.kicker)}</p>
              <h1 style="margin:0 0 14px;color:#1a2b48;font-size:24px;line-height:1.3;font-weight:700;">${escapeHtml(input.title)}</h1>
              <p style="margin:0 0 20px;color:#3a342c;font-size:15px;line-height:1.65;">${escapeHtml(input.intro)}</p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 20px;background:#f7f4ee;border:1px solid #ebe6db;border-radius:12px;overflow:hidden;">
                ${rows}
              </table>
              <p style="margin:0 0 22px;color:#57534e;font-size:14px;line-height:1.65;">${escapeHtml(input.note)}</p>
              <p style="margin:0 0 4px;color:#1a1714;font-size:15px;line-height:1.55;">
                <strong>Jeff Buleli</strong><br />
                <span style="color:#6f5210;font-size:14px;font-weight:600;">Manager</span><br />
                <strong>Africa Insight</strong><br />
                <a href="mailto:${CONTACT_EMAIL}" style="color:#1a2b48;text-decoration:none;font-weight:600;">${CONTACT_EMAIL}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px 22px;border-top:1px solid #ebe6db;text-align:center;background:#f7f4ee;">
              <p style="margin:0;font-size:11px;line-height:1.5;color:#314158;">
                © Africa Insight · ${fr ? "Analyse indépendante" : "Independent analysis"}<br />
                <a href="${escapeHtml(siteUrl())}" style="color:#1a2b48;text-decoration:none;">www.africa-insight.org</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function inquiryRows(inquiry: AdInquiryRow, locale: "fr" | "en"): Array<[string, string]> {
  const fr = locale === "fr";
  return [
    [fr ? "Référence" : "Reference", inquiry.reference],
    [fr ? "Société" : "Company", inquiry.company],
    [fr ? "Contact" : "Contact", inquiry.name],
    ["Email", inquiry.email],
    [fr ? "Téléphone" : "Phone", inquiry.phone || "—"],
    [fr ? "Zones" : "Zones", zoneSummary(inquiry.zones, locale)],
    [fr ? "Durée" : "Duration", durationLabel(inquiry.duration, locale)],
    [fr ? "Début souhaité" : "Preferred start", inquiry.startDate || "—"],
    [fr ? "URL de destination" : "Destination URL", inquiry.destinationUrl || "—"],
    [fr ? "Message" : "Message", inquiry.message || "—"],
  ];
}

async function sendResend(input: {
  to: string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}): Promise<string> {
  if (!canSend()) return "skipped";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromAddress(),
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
      reply_to: input.replyTo,
    }),
  }).catch((err) => {
    console.error("ads email network error", err);
    return null;
  });

  if (!res) return "network_error";
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error("ads email failed", res.status, body.slice(0, 300));
    return `error_${res.status}`;
  }
  return "sent";
}

export async function sendAdInquiryEmails(inquiry: AdInquiryRow): Promise<{
  staff: string;
  user: string;
}> {
  const locale = inquiry.locale === "en" ? "en" : "fr";
  const adsUrl = `${siteUrl()}/${locale}/ads`;
  const rows = inquiryRows(inquiry, locale);
  const text = rows.map(([label, value]) => `${label}: ${value}`).join("\n");

  const staffHtml = layout({
    locale: "fr",
    preheader: `Nouvelle demande ${inquiry.reference} · ${inquiry.company}`,
    kicker: "Nouvelle demande",
    title: `Régie · ${inquiry.reference}`,
    intro: `${inquiry.company} a envoyé une demande de réservation depuis ${adsUrl}.`,
    rows: inquiryRows(inquiry, "fr"),
    note: "Répondez directement à cet email pour joindre l’annonceur.",
  });

  const userHtml = layout({
    locale,
    preheader:
      locale === "fr"
        ? `Votre demande ${inquiry.reference} est enregistrée.`
        : `Your request ${inquiry.reference} is recorded.`,
    kicker: locale === "fr" ? "Demande reçue" : "Request received",
    title:
      locale === "fr"
        ? "Votre demande publicitaire est enregistrée"
        : "Your advertising request is recorded",
    intro:
      locale === "fr"
        ? "Merci. La régie Africa Insight a bien reçu votre demande. Nous confirmons la disponibilité, le prix et les dates par email."
        : "Thank you. The Africa Insight advertising desk has received your request. We will confirm availability, price, and dates by email.",
    rows,
    note:
      locale === "fr"
        ? `Conservez la référence ${inquiry.reference}. Aucun paiement n’est demandé à cette étape.`
        : `Keep reference ${inquiry.reference}. No payment is requested at this stage.`,
  });

  const staff = await sendResend({
    to: STAFF_TO,
    subject: `[Africa Insight] Demande pub ${inquiry.reference} · ${inquiry.company}`,
    html: staffHtml,
    text: `Nouvelle demande ${inquiry.reference}\n\n${text}${signatureText()}`,
    replyTo: inquiry.email,
  });

  const user = await sendResend({
    to: [inquiry.email],
    subject:
      locale === "fr"
        ? `Africa Insight · demande ${inquiry.reference} reçue`
        : `Africa Insight · request ${inquiry.reference} received`,
    html: userHtml,
    text:
      (locale === "fr"
        ? `Votre demande ${inquiry.reference} est enregistrée.\n\n${text}`
        : `Your request ${inquiry.reference} is recorded.\n\n${text}`) +
      signatureText(),
    replyTo: CONTACT_EMAIL,
  });

  return { staff, user };
}
