export async function onRequestGet({ env }) {
  const empty = () =>
    new Response(null, {
      status: 204,
      headers: { "Cache-Control": "no-store" },
    });
  if (env.SPONSORS_APPROVED !== "true" || !env.DB || env.ACCOUNT_AUD)
    return empty();
  const rows = await env.DB.prepare(
    `SELECT r.*,p.dimensions,c.title,c.href FROM ad_placement_rules r JOIN ad_placements p ON p.id=r.placement JOIN ad_providers a ON a.name=r.provider JOIN sponsorship_campaigns c ON c.provider=a.name WHERE r.placement NOT IN ('guide-sidebar','guide-inline') AND a.status='approved' AND p.enabled=1 AND c.enabled=1 AND date('now') BETWEEN c.start AND c.end AND (SELECT value FROM website_settings WHERE key='advertising')='on' ORDER BY r.priority DESC,c.id DESC`,
  ).all();
  let partners = {};
  try {
    partners = JSON.parse(env.APPROVED_LINK_PARTNERS || "{}");
  } catch {
    return empty();
  }
  const approved = rows.results.filter((row) => {
    if (row.provider === "Custom direct sponsorship provider") return true;
    try {
      const url = new URL(row.href);
      return (
        url.protocol === "https:" &&
        !url.username &&
        !url.password &&
        Object.hasOwn(partners, row.provider) &&
        Array.isArray(partners[row.provider]) &&
        partners[row.provider].includes(url.origin)
      );
    } catch {
      return false;
    }
  });
  return Response.json(approved, {
    headers: { "Cache-Control": "no-store" },
  });
}
