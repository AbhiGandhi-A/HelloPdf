import { preferences } from "./consent";

export function setupBanners() {
  const native = document.getElementById("native-placement");
  const side = document.getElementById("side-banner");
  const bottom = document.getElementById("bottom-banner");
  if (!native || !side || !bottom) return;

  const empty = new Set<string>();
  function show(slot: HTMLElement, size: string | null) {
    if (size && empty.has(size)) size = null;
    const old = slot.querySelector("iframe");
    if (old && old.dataset.size === size) return;
    old?.remove();
    slot.hidden = !size;
    if (!size) return;
    const frame = document.createElement("iframe");
    frame.dataset.size = size;
    frame.title =
      "Adsterra " + (size === "native" ? "Native Banner" : size + " Banner");
    frame.sandbox.add("allow-scripts", "allow-popups");
    frame.referrerPolicy = "origin";
    frame.loading = "lazy";
    if (size === "native") frame.height = "280";
    else [frame.width, frame.height] = size.split("x");
    frame.src = "/native-ad/" + (size === "native" ? "" : "?size=" + size);
    slot.append(frame);
  }
  const sync = () => {
    const consent = preferences();
    const gpc = (navigator as Navigator & { globalPrivacyControl?: boolean })
      .globalPrivacyControl;
    const allowed = consent.advertising && consent.personalized && !gpc;
    const width = allowed ? document.documentElement.clientWidth : 0;
    show(native, allowed ? "native" : null);
    show(
      side,
      width >= 1200 ? (innerHeight >= 760 ? "160x600" : "160x300") : null,
    );
    show(
      bottom,
      width >= 760
        ? "728x90"
        : width >= 500
          ? "468x60"
          : width >= 320
            ? "320x50"
            : width >= 300
              ? "300x250"
              : null,
    );
  };
  window.addEventListener("message", (event) => {
    if (event.data?.type === "hellopdf-ad-empty") {
      for (const slot of [native, side, bottom]) {
        const banner = slot.querySelector("iframe");
        if (banner && event.source === banner.contentWindow) {
          empty.add(banner.dataset.size!);
          show(slot, null);
          return;
        }
      }
      return;
    }
    const frame = native.querySelector("iframe");
    if (
      !frame ||
      event.source !== frame.contentWindow ||
      !Number.isFinite(event.data?.nativeHeight)
    )
      return;
    frame.height = String(
      Math.max(80, Math.min(1200, event.data.nativeHeight)),
    );
  });
  window.addEventListener("preferences", sync);
  window.addEventListener("pageshow", sync);
  let timer: number;
  window.addEventListener("resize", () => {
    clearTimeout(timer);
    timer = window.setTimeout(sync, 200);
  });
  sync();
}
