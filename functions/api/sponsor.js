export async function onRequestGet({ env }) {
  const empty = () =>
    new Response(null, {
      status: 204,
      headers: { "Cache-Control": "no-store" },
    });
  if (env.SPONSORS_APPROVED !== "true" || !env.DB || env.ACCOUNT_AUD)
    return empty();
  const rows = await env.DB.prepare(
    `SELECT r.*,p.dimensions,c.title,c.href FROM ad_placement_rules r JOIN ad_placements p ON p.id=r.placement JOIN ad_providers a ON a.name=r.provider CROSS JOIN sponsorship_campaigns c WHERE r.placement NOT IN ('guide-sidebar','guide-inline') AND a.name='Custom direct sponsorship provider' AND a.status='approved' AND p.enabled=1 AND c.enabled=1 AND date('now') BETWEEN c.start AND c.end AND (SELECT value FROM website_settings WHERE key='advertising')='on' ORDER BY r.priority DESC,c.id DESC`,
  ).all();
  return Response.json(rows.results, {
    headers: { "Cache-Control": "no-store" },
  });
}
