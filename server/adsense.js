// Read-only publisher reports. Use one dedicated AdSense account per deployment.
export async function report(env, day, currency) {
  const account = env.ADSENSE_ACCOUNT;
  if (
    !/^pub-[0-9]{16}$/.test(account) ||
    !env.ADSENSE_ACCESS_TOKEN ||
    !["GBP", "EUR", "USD", "INR"].includes(currency)
  )
    throw Error("Configuration required");
  if (
    !/^\d{4}-\d\d-\d\d$/.test(day) ||
    new Date(day).toISOString().slice(0, 10) !== day
  )
    throw Error("Invalid day");
  const url = new URL(
    "https://adsense.googleapis.com/v2/accounts/" +
      account +
      "/reports:generate",
  );
  const metrics = [
    "ESTIMATED_EARNINGS",
    "IMPRESSIONS",
    "PAGE_VIEWS",
    "AD_REQUESTS",
    "MATCHED_AD_REQUESTS",
  ];
  url.searchParams.set("currencyCode", currency);
  url.searchParams.set("dateRange", "CUSTOM");
  for (const prefix of ["startDate", "endDate"])
    ["year", "month", "day"].forEach((field, i) =>
      url.searchParams.set(
        prefix + "." + field,
        String(Number(day.split("-")[i])),
      ),
    );
  for (const metric of metrics) url.searchParams.append("metrics", metric);
  const response = await fetch(url, {
    headers: { Authorization: "Bearer " + env.ADSENSE_ACCESS_TOKEN },
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw Error("Report unavailable");
  const body = await response.json();
  if (
    body.warnings?.length ||
    body.headers?.map((h) => h.name).join() !== metrics.join() ||
    body.headers[0].currencyCode !== currency ||
    Number(body.totalMatchedRows) !== 1
  )
    throw Error("Review report");
  const [amount, ...counts] = body.rows[0].cells.map((c) => c.value);
  if (
    !/^\d{1,10}(?:\.\d+)?$/.test(amount) ||
    counts.length !== 4 ||
    counts.some((n) => !/^\d{1,12}$/.test(n))
  )
    throw Error("Invalid report");
  const [units, fraction = ""] = amount.split(".");
  const minor =
    Number(units) * 100 +
    Number(fraction.padEnd(2, "0").slice(0, 2)) +
    (Number(fraction[2]) >= 5 ? 1 : 0);
  return [
    day,
    "Google AdSense",
    currency,
    "estimated",
    "",
    "",
    "",
    minor,
    ...counts.map(Number),
  ];
}
