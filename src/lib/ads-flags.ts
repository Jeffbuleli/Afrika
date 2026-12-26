/** Article open popup (Ads015). Off unless NEXT_PUBLIC_ARTICLE_ADS_POPUP_ENABLED=true at build. */
export function isArticleAdsPopupEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ARTICLE_ADS_POPUP_ENABLED === "true";
}