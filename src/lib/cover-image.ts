/** Local `/covers/*` assets are served from `public/`; skip Next optimizer (VPS timeouts on some JPEGs). */
export function shouldUnoptimizeCoverSrc(src: string): boolean {
  return (
    src.startsWith("/covers/") ||
    src.startsWith("https://upload.wikimedia.org/")
  );
}