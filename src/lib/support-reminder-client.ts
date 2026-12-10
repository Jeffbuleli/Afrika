/** Client-only counters for reader support prompts (localStorage). */

export const SUPPORT_STORAGE = {
  reads: "ai-sr-reads",
  snooze: "ai-sr-snooze",
  sessionHidePromo: "ai-sr-hide-promo-session",
} as const;

export function getArticleReadCount(): number {
  if (typeof window === "undefined") return 0;
  try {
    return Number(localStorage.getItem(SUPPORT_STORAGE.reads) || 0);
  } catch {
    return 0;
  }
}

export function incrementArticleReadCount(): void {
  try {
    const n = getArticleReadCount() + 1;
    localStorage.setItem(SUPPORT_STORAGE.reads, String(n));
  } catch {
    /* ignore */
  }
}

export function isSupportSnoozed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const snooze = Number(localStorage.getItem(SUPPORT_STORAGE.snooze) || 0);
    return snooze > 0 && Date.now() < snooze;
  } catch {
    return false;
  }
}

export function snoozeSupportPrompts(days: number): void {
  const ms = days * 24 * 60 * 60 * 1000;
  try {
    localStorage.setItem(SUPPORT_STORAGE.snooze, String(Date.now() + ms));
  } catch {
    /* ignore */
  }
}

export function isPromoHiddenThisSession(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(SUPPORT_STORAGE.sessionHidePromo) === "1";
  } catch {
    return false;
  }
}

export function hidePromoThisSession(): void {
  try {
    sessionStorage.setItem(SUPPORT_STORAGE.sessionHidePromo, "1");
  } catch {
    /* ignore */
  }
}