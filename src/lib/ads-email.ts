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

function layout(input: {
  locale: "fr" | "en";
  kicker: string;
  title: string;
  intro: string;
  rows: Array<[string, string]>;
  footer: string;
}) {
  const rows = input.rows
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #e6e0d6;color:#6b6258;font-size:13px;width:38%;vertical-align:top;">${escapeHtml(label)}</td>
          <td style="padding:10px 0;border-bottom:1px solid #e6e0d6;color:#1a2b48;font-size:14px;font-weight:600;vertical-align:top;">${escapeHtml(value)}</td>
        </tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="${input.locale}">
  <body style="margin:0;padding:0;background:#f4efe6;font-family:Georgia,'Times New Roman',serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4efe6;padding:28px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fffdf8;border:1px solid #e0d8cc;">
            <tr>
              <td style="background:#1a2b48;padding:22px 28px;">
                <p style="margin:0;color:#f4efe6;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;font-family:Arial,sans-serif;">Africa Insight</p>
                <p style="margin:8px 0 0;color:#ffffff;font-size:22px;line-height:1.3;">${escapeHtml(input.title)}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <p style="margin:0 0 8px;color:#9a4b2f;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;font-family:Arial,sans-serif;">${escapeHtml(input.kicker)}</p>
                <p style="margin:0 0 22px;color:#4d463e;font-size:15px;line-height:1.6;font-family:Arial,sans-serif;">${escapeHtml(input.intro)}</p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">${rows}</table>
                <p style="margin:24px 0 0;color:#6b6258;font-size:13px;line-height:1.6;font-family:Arial,sans-serif;">${escapeHtml(input.footer)}</p>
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
    kicker: "Nouvelle demande",
    title: `Régie · ${inquiry.reference}`,
    intro: `${inquiry.company} a envoyé une demande de réservation depuis ${adsUrl}.`,
    rows: inquiryRows(inquiry, "fr"),
    footer: "Répondez directement à cet email pour joindre l’annonceur.",
  });

  const userHtml = layout({
    locale,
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
    footer:
      locale === "fr"
        ? `Conservez la référence ${inquiry.reference}. Aucun paiement n’est demandé à cette étape.`
        : `Keep reference ${inquiry.reference}. No payment is requested at this stage.`,
  });

  const staff = await sendResend({
    to: STAFF_TO,
    subject: `[Africa Insight] Demande pub ${inquiry.reference} · ${inquiry.company}`,
    html: staffHtml,
    text: `Nouvelle demande ${inquiry.reference}\n\n${text}`,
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
      locale === "fr"
        ? `Votre demande ${inquiry.reference} est enregistrée.\n\n${text}`
        : `Your request ${inquiry.reference} is recorded.\n\n${text}`,
    replyTo: "info@africa-insight.org",
  });

  return { staff, user };
}
