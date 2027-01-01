const version = 1;
type Choices = {
  analytics: boolean;
  advertising: boolean;
  personalized: boolean;
  version: number;
};
export function preferences(): Choices {
  try {
    const p = JSON.parse(localStorage.getItem("hellopdf-consent") || "null");
    if (
      p?.version === version &&
      ["analytics", "advertising", "personalized"].every(
        (k) => typeof p[k] === "boolean",
      )
    )
      return p;
  } catch {}
  return {
    analytics: false,
    advertising: false,
    personalized: false,
    version: 0,
  };
}
export function track(event: string, tool = "") {
  if (import.meta.env.PUBLIC_METRICS !== "true" || !preferences().analytics)
    return;
  void fetch("/api/metrics", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event, tool }),
    credentials: "omit",
    referrerPolicy: "no-referrer",
    keepalive: true,
  }).catch(() => {});
}
export function setupConsent() {
  const dialog = document.querySelector<HTMLDialogElement>("#prefs")!;
  const options = ["analytics", "advertising", "personalized"] as const;
  const checkbox = (k: string) =>
    dialog.querySelector<HTMLInputElement>("#" + k)!;
  const sync = () => {
    checkbox("personalized").disabled = !checkbox("advertising").checked;
    if (checkbox("personalized").disabled)
      checkbox("personalized").checked = false;
  };
  function open() {
    const current = preferences();
    for (const k of options) checkbox(k).checked = current[k];
    sync();
    if (notice) notice.hidden = true;
    dialog.showModal();
  }
  const notice = document.getElementById("ad-choice");
  if (notice) {
    const syncNotice = () => {
      notice.hidden = Boolean(
        preferences().version ||
        dialog.open ||
        (navigator as Navigator & { globalPrivacyControl?: boolean })
          .globalPrivacyControl,
      );
    };
    for (const button of notice.querySelectorAll<HTMLButtonElement>(
      "[data-ads]",
    )) {
      button.onclick = () => {
        const allow = button.dataset.ads === "yes";
        localStorage.setItem(
          "hellopdf-consent",
          JSON.stringify({
            ...preferences(),
            advertising: allow,
            personalized: allow,
            version,
          }),
        );
        window.dispatchEvent(new Event("preferences"));
      };
    }
    window.addEventListener("preferences", syncNotice);
    window.addEventListener("pageshow", syncNotice);
    dialog.addEventListener("close", syncNotice);
    syncNotice();
  }
  document.getElementById("cookies")!.onclick = open;
  checkbox("advertising").onchange = sync;
  dialog.querySelectorAll<HTMLButtonElement>("[data-choice]").forEach(
    (button) =>
      (button.onclick = () => {
        const mode = button.dataset.choice;
        const values = Object.fromEntries(
          options.map((k) => [
            k,
            mode === "all" || (mode === "save" && checkbox(k).checked),
          ]),
        );
        localStorage.setItem(
          "hellopdf-consent",
          JSON.stringify({ ...values, version }),
        );
        dialog.close();
        window.dispatchEvent(new Event("preferences"));
      }),
  );
  if (
    !preferences().version &&
    (import.meta.env.PUBLIC_METRICS === "true" ||
      import.meta.env.PUBLIC_SPONSORS === "true" ||
      import.meta.env.PUBLIC_CF_BEACON)
  )
    open();
  window.addEventListener("storage", (e) => {
    if (e.key === "hellopdf-consent" || e.key === null)
      window.dispatchEvent(new Event("preferences"));
  });
  window.addEventListener("preferences", configureBeacon);
  configureBeacon();
  track("view");
}

function configureBeacon() {
  const token = import.meta.env.PUBLIC_CF_BEACON;
  if (
    !token ||
    !/^\w{32}$/.test(token) ||
    !document.querySelector('meta[name="public-guide"]') ||
    location.search ||
    location.hash ||
    document.referrer
  )
    return;
  const existing = document.getElementById("insights");
  if (!preferences().analytics) {
    if (existing) location.reload();
    return;
  }
  if (existing) return;
  const beacon = document.createElement("script");
  beacon.id = "insights";
  beacon.defer = true;
  beacon.referrerPolicy = "no-referrer";
  beacon.src = "https://static.cloudflareinsights.com/beacon.min.js";
  beacon.setAttribute("data-cf-beacon", JSON.stringify({ token }));
  document.head.append(beacon);
}
