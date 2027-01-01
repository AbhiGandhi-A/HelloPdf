import { escape as e, response, sameSite } from "../../server/security.js";
const topics = [
  "Support",
  "Report a problem",
  "Advertising",
  "Partnership",
  "Refund",
];
export async function onRequest({ request, env, waitUntil }) {
  const url = new URL(request.url);
  if (
    !env.DB ||
    !env.TURNSTILE_SITE_KEY ||
    !env.TURNSTILE_SECRET ||
    !env.RATE_SECRET
  )
    return response(
      "Contact form unavailable. Please return to the help center.",
      503,
    );
  const send = (content) => {
    const res = response(
      '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Contact | HelloPDF</title><link rel="stylesheet" href="/console.css"><main class="single"><a href="/">HelloPDF</a><h1>Contact us</h1>' +
        content +
        "</main></html>",
      200,
      "text/html",
    );
    res.headers.set(
      "Content-Security-Policy",
      "default-src 'none'; script-src https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; style-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    );
    return res;
  };
  if (request.method === "GET")
    return send(
      '<section><p>Do not include file names, document text, passwords or payment details. We store your email and message for the support team.</p><form method="post"><label>Topic<select name="topic">' +
        topics
          .map(
            (t, i) =>
              "<option " +
              (url.searchParams.get("topic") === String(i) ? "selected" : "") +
              ">" +
              t +
              "</option>",
          )
          .join("") +
        '</select></label><label>Reply email<input required type="email" maxlength="254" name="email"></label><label>Message<textarea required minlength="10" maxlength="2000" name="message"></textarea></label><div class="cf-turnstile" data-action="contact" data-sitekey="' +
        e(env.TURNSTILE_SITE_KEY) +
        '"></div><button type="submit">Send message</button></form></section><script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>',
    );
  if (!sameSite(request, 18000)) return response("Rejected", 403);
  const data = await request.formData();
  const email = String(data.get("email") || "").trim(),
    message = String(data.get("message") || "").trim(),
    topic = data.get("topic"),
    token = data.get("cf-turnstile-response");
  if (
    !topics.includes(topic) ||
    !/^\S+@\S+\.\S+$/.test(email) ||
    email.length > 254 ||
    message.length < 10 ||
    message.length > 2000 ||
    typeof token !== "string" ||
    !token ||
    token.length > 2048
  )
    return response("Check the fields and security challenge.", 400);
  const ip = request.headers.get("cf-connecting-ip") || "local";
  const period = Math.floor(Date.now() / 3600000);
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(env.RATE_SECRET + ":" + period + ":" + ip),
  );
  const bucket = Array.from(new Uint8Array(digest)).join("-");
  const hit = await env.DB.prepare(
    "INSERT INTO contact_limits VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count",
  )
    .bind(bucket, (period + 1) * 3600)
    .first();
  if (hit.count > 5)
    return response("Hourly limit reached. Try again later.", 429);
  const result = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET,
        response: token,
      }),
      signal: AbortSignal.timeout(8000),
    },
  ).then((r) => r.json());
  if (
    !result.success ||
    result.hostname !== url.hostname ||
    result.action !== "contact"
  )
    return response("Please repeat the security challenge.", 403);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM contact_limits WHERE expires<unixepoch()"),
    env.DB.prepare(
      "INSERT INTO contact_messages(email,message) VALUES(?,?)",
    ).bind(email, topic + " — " + message),
  ]);
  if (waitUntil && env.SUPPORT_ALERT_URL && env.SUPPORT_ALERT_TOKEN) {
    waitUntil(
      notifySupport(env).catch(() =>
        env.DB.prepare(
          "INSERT INTO system_events(kind,value) VALUES('Support notification failed',1)",
        ).run(),
      ),
    );
  }
  return send(
    '<section>Message received. <a href="/">Return to tools</a></section>',
  );
}

async function notifySupport(env) {
  const url = new URL(env.SUPPORT_ALERT_URL);
  if (url.protocol !== "https:" || url.username || url.password)
    throw Error("Invalid alert endpoint");
  const res = await fetch(url, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(5000),
    headers: {
      Authorization: "Bearer " + env.SUPPORT_ALERT_TOKEN,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      event: "contact.received",
      message: "New enquiry in the HelloPDF support inbox.",
    }),
  });
  if (!res.ok) throw Error("Support notification failed");
}
