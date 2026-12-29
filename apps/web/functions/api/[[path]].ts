/**
 * Same-origin reverse proxy for /api/* on Cloudflare Pages -> Railway API backend.
 * Keeps session cookies first-party (HttpOnly; Secure; SameSite=Lax) with zero CORS issues
 * while serving all PWA HTML/JS/CSS/icons from Cloudflare's global CDN (including India PoPs).
 */
interface Env {
  API_ORIGIN?: string;
}

const DEFAULT_API_ORIGIN = "https://apna-rashan.up.railway.app";
const HOP_BY_HOP = new Set([
  "host",
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "cf-connecting-ip",
  "cf-ipcountry",
  "cf-ray",
  "cf-visitor",
  "x-forwarded-host",
]);

export const onRequest = async (context: { request: Request; env: Env }): Promise<Response> => {
  const { request, env } = context;
  const origin = (env.API_ORIGIN || DEFAULT_API_ORIGIN).replace(/\/$/, "");
  const incomingUrl = new URL(request.url);
  const targetUrl = `${origin}${incomingUrl.pathname}${incomingUrl.search}`;

  const headers = new Headers();
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP.has(key.toLowerCase())) {
      headers.set(key, value);
    }
  });
  const clientIp = request.headers.get("cf-connecting-ip");
  if (clientIp) {
    headers.set("x-forwarded-for", clientIp);
  }
  headers.set("x-forwarded-proto", "https");

  const init: RequestInit = {
    method: request.method,
    headers,
    redirect: "manual",
  };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
    // Required by Workers runtime when streaming a ReadableStream body.
    (init as RequestInit & { duplex?: "half" }).duplex = "half";
  }

  const upstream = await fetch(targetUrl, init);
  const resHeaders = new Headers(upstream.headers);
  // Ensure Set-Cookie binds to the pages.dev host (Railway sends host-only cookies).
  resHeaders.delete("content-encoding");

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: resHeaders,
  });
};
