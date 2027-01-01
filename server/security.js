import { createRemoteJWKSet, jwtVerify } from "jose";
const sets = new Map();
export async function identity(request, issuer, audience) {
  if (!audience || !/^https:\/\/[\w-]+\.cloudflareaccess\.com$/.test(issuer))
    return null;
  const token = request.headers.get("cf-access-jwt-assertion");
  if (!token) return null;
  if (!sets.has(issuer))
    sets.set(
      issuer,
      createRemoteJWKSet(new URL("/cdn-cgi/access/certs", issuer)),
    );
  try {
    const { payload } = await jwtVerify(token, sets.get(issuer), {
      issuer,
      audience,
      algorithms: ["RS256"],
      requiredClaims: ["email", "exp", "sub"],
    });
    if (typeof payload.email !== "string" || !payload.email.includes("@"))
      return null;
    return { email: payload.email.toLowerCase(), id: payload.sub };
  } catch {
    return null;
  }
}
export function sameSite(request, max = 64000) {
  const size = Number(request.headers.get("content-length") ?? Infinity);
  return (
    request.method === "POST" &&
    size >= 0 &&
    size <= max &&
    request.headers.get("origin") === new URL(request.url).origin
  );
}
export const escape = (value) =>
  String(value ?? "No data available").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export function response(body, status = 200, type = "text/plain") {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": type + "; charset=utf-8",
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy":
        "default-src 'none'; img-src 'self'; style-src 'self'; script-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    },
  });
}
export const html = (title, body) =>
  response(
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
      escape(title) +
      ' | HelloPDF</title><link rel="stylesheet" href="/console.css"><script defer src="/console.js"></script><body>' +
      body +
      "</body></html>",
    200,
    "text/html",
  );
