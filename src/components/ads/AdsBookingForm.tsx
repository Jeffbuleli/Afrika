"use client";

import { useEffect, useMemo, useState } from "react";
import { AD_DURATIONS, type AdDuration } from "@/lib/ads-rates";
import {
  AD_SLOT_LABELS,
  SELLABLE_AD_SLOTS,
  adSlotByCode,
} from "@/lib/ads-slots";
import type { Locale } from "@/lib/i18n";

const COPY = {
  fr: {
    kicker: "Réservation",
    title: "Demander un espace",
    lead: "Cochez les zones vues sur le site, indiquez la durée, puis envoyez. La régie confirme ensuite la disponibilité par email.",
    company: "Société",
    name: "Nom du contact",
    email: "Email",
    phone: "Téléphone",
    optional: "facultatif",
    zones: "Zones",
    zonesHint: "Les codes Ads001, Ads002… sont affichés sur chaque emplacement.",
    duration: "Durée",
    start: "Début souhaité",
    url: "URL de destination",
    urlHint: "HTTPS, facultatif à cette étape",
    message: "Précisions",
    messageHint: "Création, marché, ou question",
    accept: "J’accepte les conditions de la régie et le traitement de cette demande.",
    send: "Envoyer la demande",
    sending: "Envoi…",
    error: "La demande n’a pas pu être envoyée. Vérifiez les champs.",
    successKicker: "Demande enregistrée",
    successTitle: "Nous avons bien reçu votre demande",
    successBody:
      "Une copie est conservée côté régie. Un email de confirmation part vers l’adresse indiquée, et l’équipe est notifiée.",
    successEmail:
      "Si l’email n’arrive pas tout de suite, conservez la référence ci-dessous.",
    reference: "Référence",
    again: "Envoyer une autre demande",
  },
  en: {
    kicker: "Booking",
    title: "Request a placement",
    lead: "Tick the zones shown on the site, choose a duration, then send. Advertising will confirm availability by email.",
    company: "Company",
    name: "Contact name",
    email: "Email",
    phone: "Phone",
    optional: "optional",
    zones: "Zones",
    zonesHint: "Codes such as Ads001 and Ads002 appear on each placement.",
    duration: "Duration",
    start: "Preferred start",
    url: "Destination URL",
    urlHint: "HTTPS, optional at this stage",
    message: "Notes",
    messageHint: "Creative, market, or a question",
    accept: "I accept the advertising terms and the processing of this request.",
    send: "Send request",
    sending: "Sending…",
    error: "The request could not be sent. Check the fields.",
    successKicker: "Request recorded",
    successTitle: "We have received your request",
    successBody:
      "A copy is kept by the advertising desk. A confirmation email is sent to the address provided, and the team is notified.",
    successEmail:
      "If the email does not arrive immediately, keep the reference below.",
    reference: "Reference",
    again: "Send another request",
  },
} as const;

export function AdsBookingForm({
  locale,
  initialZone,
}: {
  locale: Locale;
  initialZone?: string | null;
}) {
  const t = COPY[locale];
  const preselected = useMemo(() => {
    if (!initialZone || !adSlotByCode(initialZone)) return [];
    return [initialZone];
  }, [initialZone]);

  const [zones, setZones] = useState<string[]>(preselected);
  const [duration, setDuration] = useState<AdDuration>("30");
  const [status, setStatus] = useState<"idle" | "sending" | "ok" | "error">(
    "idle",
  );
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const [formOpenedAt, setFormOpenedAt] = useState(0);

  useEffect(() => {
    setFormOpenedAt(Date.now());
  }, []);

  useEffect(() => {
    setZones(preselected);
  }, [preselected]);

  function toggleZone(code: string) {
    setZones((current) =>
      current.includes(code)
        ? current.filter((item) => item !== code)
        : [...current, code],
    );
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setError("");
    const form = event.currentTarget;
    const data = new FormData(form);

    try {
      const res = await fetch("/api/ads/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: data.get("company"),
          name: data.get("name"),
          email: data.get("email"),
          phone: data.get("phone"),
          zones,
          duration,
          startDate: data.get("startDate"),
          destinationUrl: data.get("destinationUrl"),
          message: data.get("message"),
          website: data.get("website"),
          formOpenedAt: formOpenedAt || Date.now(),
          accepted: data.get("accepted") === "on",
          locale,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        reference?: string;
        emailSent?: boolean;
      };
      if (!res.ok) {
        setStatus("error");
        setError(json.error || t.error);
        return;
      }
      setReference(json.reference || "");
      setEmailSent(Boolean(json.emailSent));
      setStatus("ok");
    } catch {
      setStatus("error");
      setError(t.error);
    }
  }

  if (status === "ok") {
    return (
      <section
        id="book"
        className="border border-line bg-paper px-5 py-8 sm:px-8 sm:py-10"
      >
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-accent-deep">
          {t.successKicker}
        </p>
        <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-navy">
          {t.successTitle}
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft">
          {t.successBody}
        </p>
        {!emailSent ? (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
            {t.successEmail}
          </p>
        ) : null}
        <div className="mt-6 border border-line bg-paper-deep/50 px-4 py-4">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-ink-soft">
            {t.reference}
          </p>
          <p className="mt-2 font-mono text-lg text-navy">{reference}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setStatus("idle");
            setReference("");
            setFormOpenedAt(Date.now());
          }}
          className="mt-6 inline-flex min-h-11 items-center text-sm font-medium text-navy hover:text-accent-deep"
        >
          {t.again}
        </button>
      </section>
    );
  }

  return (
    <section id="book" className="border border-line bg-paper-deep/30 px-5 py-7 sm:px-8 sm:py-9">
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-accent-deep">
        {t.kicker}
      </p>
      <h2 className="mt-3 text-xl font-semibold tracking-[-0.03em] text-navy sm:text-2xl">
        {t.title}
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">{t.lead}</p>

      <form onSubmit={(event) => void onSubmit(event)} className="mt-7 grid gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs uppercase tracking-[0.14em] text-ink-soft">
              {t.company}
            </span>
            <input
              name="company"
              required
              minLength={2}
              maxLength={120}
              className="mt-1 w-full border border-line bg-paper px-3 py-2.5 outline-none focus:border-accent"
            />
          </label>
          <label className="block">
            <span className="text-xs uppercase tracking-[0.14em] text-ink-soft">
              {t.name}
            </span>
            <input
              name="name"
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
              className="mt-1 w-full border border-line bg-paper px-3 py-2.5 outline-none focus:border-accent"
            />
          </label>
          <label className="block">
            <span className="text-xs uppercase tracking-[0.14em] text-ink-soft">
              {t.email}
            </span>
            <input
              name="email"
              type="email"
              required
              maxLength={120}
              autoComplete="email"
              className="mt-1 w-full border border-line bg-paper px-3 py-2.5 outline-none focus:border-accent"
            />
          </label>
          <label className="block">
            <span className="text-xs uppercase tracking-[0.14em] text-ink-soft">
              {t.phone}{" "}
              <span className="normal-case tracking-normal">({t.optional})</span>
            </span>
            <input
              name="phone"
              type="tel"
              maxLength={40}
              autoComplete="tel"
              className="mt-1 w-full border border-line bg-paper px-3 py-2.5 outline-none focus:border-accent"
            />
          </label>
        </div>

        <fieldset>
          <legend className="text-xs uppercase tracking-[0.14em] text-ink-soft">
            {t.zones}
          </legend>
          <p className="mt-1 text-xs text-ink-soft">{t.zonesHint}</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {SELLABLE_AD_SLOTS.map((slot) => {
              const meta = AD_SLOT_LABELS[slot];
              const code = meta.code || "";
              const checked = zones.includes(code);
              return (
                <label
                  key={slot}
                  className={`flex cursor-pointer items-start gap-3 border px-3 py-3 ${
                    checked
                      ? "border-navy bg-paper"
                      : "border-line bg-paper/70 hover:border-navy/40"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleZone(code)}
                    className="mt-1"
                  />
                  <span>
                    <span className="block font-mono text-xs font-semibold text-navy">
                      {code}
                    </span>
                    <span className="mt-0.5 block text-sm text-ink">
                      {locale === "fr" ? meta.fr : meta.en}
                    </span>
                    <span className="mt-0.5 block font-mono text-[0.7rem] text-ink-soft">
                      {meta.format}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs uppercase tracking-[0.14em] text-ink-soft">
              {t.duration}
            </span>
            <select
              value={duration}
              onChange={(event) => setDuration(event.target.value as AdDuration)}
              className="mt-1 w-full border border-line bg-paper px-3 py-2.5 outline-none focus:border-accent"
            >
              {AD_DURATIONS.map((item) => (
                <option key={item.id} value={item.id}>
                  {locale === "fr" ? item.fr : item.en}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs uppercase tracking-[0.14em] text-ink-soft">
              {t.start}{" "}
              <span className="normal-case tracking-normal">({t.optional})</span>
            </span>
            <input
              name="startDate"
              type="date"
              className="mt-1 w-full border border-line bg-paper px-3 py-2.5 outline-none focus:border-accent"
            />
          </label>
        </div>

        <label className="block">
          <span className="text-xs uppercase tracking-[0.14em] text-ink-soft">
            {t.url}
          </span>
          <input
            name="destinationUrl"
            type="url"
            placeholder="https://"
            className="mt-1 w-full border border-line bg-paper px-3 py-2.5 outline-none focus:border-accent"
          />
          <span className="mt-1 block text-xs text-ink-soft">{t.urlHint}</span>
        </label>

        <label className="block">
          <span className="text-xs uppercase tracking-[0.14em] text-ink-soft">
            {t.message}{" "}
            <span className="normal-case tracking-normal">({t.optional})</span>
          </span>
          <textarea
            name="message"
            rows={4}
            maxLength={2000}
            placeholder={t.messageHint}
            className="mt-1 w-full resize-y border border-line bg-paper px-3 py-2.5 outline-none focus:border-accent"
          />
        </label>

        <label className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
          <span>Website</span>
          <input name="website" type="text" tabIndex={-1} autoComplete="off" />
        </label>

        <label className="flex items-start gap-3 text-sm leading-relaxed text-ink-soft">
          <input name="accepted" type="checkbox" required className="mt-1" />
          <span>{t.accept}</span>
        </label>

        {status === "error" ? (
          <p className="text-sm text-accent-deep">{error || t.error}</p>
        ) : null}

        <button
          type="submit"
          disabled={status === "sending" || zones.length === 0}
          className="inline-flex min-h-11 items-center justify-center bg-navy px-5 text-sm font-medium text-paper hover:bg-navy/90 disabled:opacity-60"
        >
          {status === "sending" ? t.sending : t.send}
        </button>
      </form>
    </section>
  );
}
