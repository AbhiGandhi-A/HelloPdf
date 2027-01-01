import { enabled, razor, planId } from "../../server/billing.js";
import {
  identity,
  html,
  escape as e,
  response,
  sameSite,
} from "../../server/security.js";
export async function onRequest({ request, env }) {
  const user = await identity(request, env.ACCOUNT_ISSUER, env.ACCOUNT_AUD);
  if (!user || !env.DB || env.ACCESS_AUD === env.ACCOUNT_AUD)
    return response("Account login required", 403);
  const db = env.DB,
    q = (sql, ...values) => db.prepare(sql).bind(...values);
  const url = new URL(request.url);
  const uid = user.id;
  const account = await q("SELECT email FROM users WHERE id=?", uid).first();
  if (!account)
    await q(
      "INSERT OR IGNORE INTO users(id,email) VALUES(?,?)",
      uid,
      user.email,
    ).run();
  if (
    (await q("SELECT email FROM users WHERE id=?", uid).first())?.email !==
    user.email
  )
    return response("Identity mismatch", 403);
  const sub = await q(
    "SELECT * FROM subscriptions WHERE user_id=? ORDER BY rowid DESC LIMIT 1",
    uid,
  ).first();
  const ongoing =
    sub && !["expired", "cancelled", "completed"].includes(sub.status);
  if (request.method === "POST") {
    if (!sameSite(request) || !enabled(env)) return response("Disabled", 403);
    const form = await request.formData(),
      action = form.get("action");
    if (action === "refund") {
      await q(
        "INSERT OR IGNORE INTO refund_requests(transaction_id) SELECT t.event_id FROM payment_transactions t JOIN subscriptions s ON t.subscription=s.id WHERE t.event_id=? AND s.user_id=? AND t.status='captured'",
        String(form.get("payment")),
        uid,
      ).run();
    } else if (action === "cancel" && ongoing && sub.status === "active") {
      await razor(env, "/" + sub.id + "/cancel", { cancel_at_cycle_end: true });
      await q(
        "UPDATE subscriptions SET cancel_requested=1 WHERE id=?",
        sub.id,
      ).run();
    } else if (!ongoing && ["monthly", "yearly"].includes(action)) {
      const lock = await q(
        "INSERT OR IGNORE INTO checkout_locks VALUES(?,unixepoch())",
        uid,
      ).run();
      if (!lock.meta.changes)
        return response("Review prior checkout before retrying.", 409);
      try {
        const result = await razor(env, "", {
          plan_id: planId(env, action),
          total_count: action === "monthly" ? 12 : 1,
          customer_notify: 1,
        });
        const link = new URL(result.short_url);
        if (
          !/^sub_[a-zA-Z0-9]+$/.test(result.id) ||
          link.protocol !== "https:" ||
          !["rzp.io", "razorpay.com", "rzp.to"].includes(link.hostname) ||
          link.username ||
          link.password
        )
          throw Error();
        await db.batch([
          q(
            "INSERT INTO subscriptions(id,user_id,plan,status,checkout_url) VALUES(?,?,?,'created',?)",
            result.id,
            uid,
            action,
            link.href,
          ),
          q("DELETE FROM checkout_locks WHERE user_id=?", uid),
        ]);
        return Response.redirect(link.href, 303);
      } catch (error) {
        if (error.rejected) {
          await q("DELETE FROM checkout_locks WHERE user_id=?", uid).run();
          return response("Checkout declined. Please retry later.", 502);
        }
        return response(
          "Checkout could not be confirmed. Contact support before retrying.",
          503,
        );
      }
    } else return response("Unavailable", 409);
    return Response.redirect(url.origin + "/account/", 303);
  }
  if (request.method !== "GET") return response("Method not allowed", 405);
  const { results } = await q(
    "SELECT t.*,i.id invoice,r.status refund FROM payment_transactions t JOIN subscriptions s ON s.id=t.subscription LEFT JOIN invoices i ON i.transaction_id=t.event_id LEFT JOIN refund_requests r ON r.transaction_id=t.event_id WHERE s.user_id=?",
    uid,
  ).all();
  const active = sub?.status === "active" && sub.end_at > Date.now() / 1000;
  if (url.searchParams.has("history")) {
    if (!active) return response("Active membership required", 403);
    const out = response(
      JSON.stringify(results, null, 2),
      200,
      "application/json",
    );
    out.headers.set(
      "Content-Disposition",
      'attachment; filename="payments.json"',
    );
    return out;
  }
  if (url.searchParams.has("receipt")) {
    const row = results.find(
      (t) => t.event_id === url.searchParams.get("receipt"),
    );
    if (!row) return response("Missing", 404);
    const out = response(
      [
        "HelloPDF payment receipt",
        row.invoice || "",
        row.event_id,
        row.currency + " " + (row.amount_minor / 100).toFixed(2),
        row.status,
      ].join("\n"),
    );
    out.headers.set(
      "Content-Disposition",
      'attachment; filename="receipt.txt"',
    );
    return out;
  }
  const button = (action, title, extra = "") =>
    '<form method="post">' +
    extra +
    '<button type="submit" name="action" value="' +
    action +
    '">' +
    title +
    "</button></form>";

  const body =
    '<main class="single"><header><a href="/">HelloPDF</a><span>' +
    e(user.email) +
    '</span><a href="/cdn-cgi/access/logout">Sign out</a></header><h1>My account</h1><section><h2>' +
    (active ? "Supporter" : "Free") +
    "</h2>" +
    (sub
      ? "<p>" +
        e(sub.plan) +
        " · " +
        e(sub.status) +
        (sub.end_at
          ? " · Period ends " +
            new Date(sub.end_at * 1000).toISOString().slice(0, 10)
          : "") +
        "</p>"
      : "") +
    (enabled(env)
      ? "<p>" +
        e(env.PAYMENTS_MODE) +
        " checkout · Verify the amount before authorizing. This agreement covers up to one year.</p>" +
        (ongoing
          ? sub.cancel_requested
            ? "Cancellation requested"
            : active
              ? button("cancel", "Cancel at period end")
              : sub.status === "created"
                ? '<a href="' + e(sub.checkout_url) + '">Continue checkout</a>'
                : "Waiting for provider confirmation"
          : button("monthly", "₹99 per month · 12 cycles") +
            button("yearly", "₹799 for one year"))
      : "Checkout disabled") +
    (active
      ? '<p><a href="?history">Export payment history (JSON)</a></p>'
      : "") +
    "</section><h2>Payments</h2>" +
    (results
      .map(
        (row) =>
          "<section>" +
          e(row.status) +
          " · " +
          e(row.currency) +
          " " +
          (row.amount_minor / 100).toFixed(2) +
          ' <a href="?receipt=' +
          encodeURIComponent(row.event_id) +
          '">Download receipt</a>' +
          (row.refund
            ? e(row.refund)
            : enabled(env)
              ? button(
                  "refund",
                  "Request refund",
                  '<input type="hidden" name="payment" value="' +
                    e(row.event_id) +
                    '">',
                )
              : "") +
          "</section>",
      )
      .join("") || "No data available") +
    "</main>";
  return html("My account", body);
}
