import { response } from "./security.js";
export function enabled(env) {
  const mode = env.PAYMENTS_MODE;
  return !!(
    env.DB &&
    env.RAZORPAY_KEY_SECRET &&
    env.RAZORPAY_WEBHOOK_SECRET &&
    env.RAZORPAY_MONTHLY_PLAN &&
    env.RAZORPAY_YEARLY_PLAN &&
    ((mode === "test" &&
      env.STAGE !== "production" &&
      env.RAZORPAY_KEY_ID?.startsWith("rzp_test_")) ||
      (mode === "live" &&
        env.STAGE === "production" &&
        env.LIVE_BILLING_AUTHORIZED === "true" &&
        env.RAZORPAY_KEY_ID?.startsWith("rzp_live_")))
  );
}
export async function razor(env, path, data) {
  const res = await fetch("https://api.razorpay.com/v1/subscriptions" + path, {
    method: data ? "POST" : "GET",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
    headers: {
      Authorization:
        "Basic " + btoa(env.RAZORPAY_KEY_ID + ":" + env.RAZORPAY_KEY_SECRET),
      "Content-Type": "application/json",
    },
    body: data ? JSON.stringify(data) : undefined,
  });
  if (!res.ok)
    throw Object.assign(Error("Billing service unavailable"), {
      rejected: [400, 401, 403, 422].includes(res.status),
    });
  return res.json();
}
export async function validSignature(body, signature, secret) {
  if (!secret || !signature || !/^[0-9a-f]{64}$/i.test(signature)) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  return crypto.subtle.verify(
    "HMAC",
    key,
    Uint8Array.from(signature.match(/../g), (x) => parseInt(x, 16)),
    body,
  );
}
export const planId = (env, plan) =>
  plan === "monthly" ? env.RAZORPAY_MONTHLY_PLAN : env.RAZORPAY_YEARLY_PLAN;
export async function webhook({ env, request }) {
  if (!enabled(env)) return response("Disabled", 503);
  if (Number(request.headers.get("content-length") ?? Infinity) > 128000)
    return response("Payload too large", 413);
  const body = await request.arrayBuffer(),
    eventId = request.headers.get("x-razorpay-event-id");
  if (
    !eventId ||
    eventId.length > 128 ||
    !(await validSignature(
      body,
      request.headers.get("x-razorpay-signature"),
      env.RAZORPAY_WEBHOOK_SECRET,
    ))
  )
    return response("Rejected", 401);
  const db = env.DB,
    stmt = (q, ...args) => db.prepare(q).bind(...args);
  const event = JSON.parse(new TextDecoder().decode(body));
  if (event.event === "refund.processed") {
    const refund = event.payload?.refund?.entity;
    if (
      !/^pay_[A-Za-z0-9]+$/.test(refund?.payment_id) ||
      refund.status !== "processed"
    )
      return response("Invalid refund", 400);
    const payment = await stmt(
      "SELECT amount_minor,currency FROM payment_transactions WHERE event_id=?",
      refund.payment_id,
    ).first();
    if (!payment) return response("Awaiting payment", 503);
    if (
      payment.currency !== refund.currency ||
      payment.amount_minor !== refund.amount
    )
      return response("Review partial refund", 409);
    await db.batch([
      stmt(
        "INSERT OR IGNORE INTO payment_webhooks VALUES(?,?,?)",
        eventId,
        event.event,
        event.created_at,
      ),
      stmt(
        "INSERT INTO refund_requests(transaction_id,status) VALUES(?,'processed') ON CONFLICT(transaction_id) DO UPDATE SET status='processed'",
        refund.payment_id,
      ),
      stmt(
        "UPDATE payment_transactions SET status='refunded' WHERE event_id=?",
        refund.payment_id,
      ),
    ]);
    return response("Refund recorded");
  }
  if (!event.event?.startsWith("subscription.")) return response("Ignored");
  const sub = event.payload?.subscription?.entity;
  if (!/^sub_[A-Za-z0-9]+$/.test(sub?.id))
    return response("Invalid subscription", 400);
  if (await stmt("SELECT id FROM payment_webhooks WHERE id=?", eventId).first())
    return response("Already recorded");
  const local = await stmt(
    "SELECT * FROM subscriptions WHERE id=?",
    sub.id,
  ).first();
  if (!local) return response("Awaiting local record", 503);
  const remote = await razor(env, "/" + sub.id);
  if (remote.id !== sub.id || remote.plan_id !== planId(env, local.plan))
    return response("Check plan", 409);
  const batch = [
    stmt(
      "INSERT OR IGNORE INTO payment_webhooks VALUES(?,?,?)",
      eventId,
      event.event,
      event.created_at,
    ),
    stmt(
      "UPDATE subscriptions SET status=?,end_at=?,updated=? WHERE id=? AND updated<=?",
      remote.status,
      remote.current_end ?? null,
      event.created_at,
      sub.id,
      event.created_at,
    ),
  ];
  const payment = event.payload.payment?.entity;
  if (
    event.event === "subscription.charged" &&
    payment?.status === "captured"
  ) {
    if (
      payment.currency !== "INR" ||
      payment.amount !== (local.plan === "monthly" ? 9900 : 79900) ||
      !/^pay_[a-zA-Z0-9]+$/.test(payment.id)
    )
      return response("Check payment", 409);
    batch.push(
      stmt(
        "INSERT OR IGNORE INTO payment_transactions VALUES(?,?,?,?,?)",
        payment.id,
        sub.id,
        payment.amount,
        payment.currency,
        payment.status,
      ),
    );
    if (payment.invoice_id)
      batch.push(
        stmt(
          "INSERT OR IGNORE INTO invoices(id,transaction_id) VALUES(?,?)",
          payment.invoice_id,
          payment.id,
        ),
      );
  }
  await db.batch(batch);
  return response("Recorded");
}
