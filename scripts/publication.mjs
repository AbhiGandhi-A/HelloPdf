import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
export async function publication(env, request = fetch) {
  const {
    D1_ID,
    CLOUDFLARE_ACCOUNT_ID: account,
    CLOUDFLARE_API_TOKEN: token,
  } = env;
  if (
    !/^[a-f0-9-]{36}$/.test(D1_ID) ||
    !/^[a-f0-9]{32}$/.test(account) ||
    !token
  )
    throw Error("Missing publication credentials");
  const snapshot = {};
  for (const [key, sql] of Object.entries({
    tools: "SELECT id,category,description,enabled FROM tools",
    seo: "SELECT path,title,description,canonical,indexed FROM seo_metadata",
    guides: "SELECT slug,title,body FROM blog_posts WHERE published=1",
    translations: "SELECT locale,key,value FROM translations WHERE reviewed=1",
    docsy: "SELECT name,description,android,ios,visible FROM docsy",
  })) {
    const res = await request(
      "https://api.cloudflare.com/client/v4/accounts/" +
        account +
        "/d1/database/" +
        D1_ID +
        "/query",
      {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(30000),
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sql }),
      },
    );
    if (!res.ok) throw Error("Cannot import " + key);
    const data = await res.json(),
      row = data.result?.[0];
    if (!data.success || !row?.success || !Array.isArray(row.results))
      throw Error("Invalid publication data for " + key);
    snapshot[key] = key === "docsy" ? row.results[0] : row.results;
  }
  return snapshot;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  writeFileSync(
    "src/published.json",
    JSON.stringify(await publication(process.env)),
  );
