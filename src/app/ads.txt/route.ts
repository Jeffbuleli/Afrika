import { adsenseAdsTxtLine, adsenseClient } from "@/lib/adsense";

export const dynamic = "force-dynamic";

export function GET() {
  const client = adsenseClient();
  if (!client) {
    return new Response("adsense not configured\n", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  return new Response(`${adsenseAdsTxtLine(client)}\n`, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
