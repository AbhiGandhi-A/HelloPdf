export async function onRequestGet({ env }) {
  const row = await env.DB?.prepare(
    "SELECT body FROM ads_txt_records ORDER BY id DESC LIMIT 1",
  ).first();
  return new Response(row?.body ? row.body + "\n" : "", {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
