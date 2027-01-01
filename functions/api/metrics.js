import { sameSite } from "../../server/security.js";
export async function onRequestPost({ env, request }) {
  if (!sameSite(request, 256) || env.METRICS_ENABLED !== "true" || !env.DB)
    return new Response(null, { status: 403 });
  const { event, tool } = await request.json().catch(() => ({}));
  const db = env.DB;
  const country = /^[A-Z]{2}$/.test(request.cf?.country)
    ? request.cf.country
    : "XX";
  const ua = request.headers.get("user-agent") || "";
  const device = /mobile|android/i.test(ua) ? "mobile" : "desktop",
    browser = ua.match(/Edg|Firefox|Chrome|Safari/i)?.[0] || "other";
  if (event === "view")
    await db.batch([
      db.prepare(
        "INSERT INTO analytics_daily(day,pageviews) VALUES(date('now'),1) ON CONFLICT(day) DO UPDATE SET pageviews=coalesce(pageviews,0)+1",
      ),
      db
        .prepare(
          "INSERT INTO analytics_countries VALUES(date('now'),?,1) ON CONFLICT(day,country) DO UPDATE SET views=views+1",
        )
        .bind(country),
      db
        .prepare(
          "INSERT INTO analytics_devices VALUES(date('now'),?,?,1) ON CONFLICT(day,device,browser) DO UPDATE SET views=views+1",
        )
        .bind(device, browser),
    ]);
  else if (event === "success" && typeof tool === "string")
    await db
      .prepare(
        "INSERT INTO tool_usage_daily SELECT date('now'),id,1 FROM tools WHERE id=? ON CONFLICT(day,tool) DO UPDATE SET completed=completed+1",
      )
      .bind(tool)
      .run();
  else if (event === "failure")
    await db
      .prepare(
        "INSERT INTO analytics_daily(day,failures) VALUES(date('now'),1) ON CONFLICT(day) DO UPDATE SET failures=coalesce(failures,0)+1",
      )
      .run();
  else if (event === "docsy")
    await db
      .prepare("INSERT INTO system_events(kind,value) VALUES('docsy',1)")
      .run();
  else return new Response(null, { status: 400 });
  return new Response(null, { status: 204 });
}
