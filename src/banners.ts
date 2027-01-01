import { preferences } from "./consent";

const keys: Record<string, string> = {
  "728x90": "61b3fa872911145300b0ee3d8f11e9a1",
  "160x600": "a7bf88a9136a0b661afd4a7de4947094",
  "468x60": "fa66bcbebaa23294f9d916fccc56ca3e",
  "300x250": "2907b7b4abdab55a5db9a3f63d287e2b",
  "160x300": "8d2eb58e6ac25de7e5ad5db284313a36",
  "320x50": "ed38d9a83be2a9d793ef3c49cae509bd",
};
const nativeKey = "a8898932e956035d7109aa901898ee08";
function allowed() {
  const p = preferences();
  return (
    p.advertising &&
    p.personalized &&
    !(navigator as Navigator & { globalPrivacyControl?: boolean })
      .globalPrivacyControl
  );
}

export function setupBanners() {
  const native = document.getElementById("native-placement");
  const side = document.getElementById("side-banner");
  const bottom = document.getElementById("bottom-banner");
  if (!native || !side || !bottom || location.pathname !== "/") return;
  const slots = [native, side, bottom];
  const empty = new Set<string>();
  let started = false;
  // Fixed banners share the provider's global atOptions. Finish each loader before assigning the next.
  let pending = Promise.resolve();
  const waiting = new Map<Element, () => void>();
  const observer =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (!entry.isIntersecting) continue;
              const start = waiting.get(entry.target);
              waiting.delete(entry.target);
              observer?.unobserve(entry.target);
              start?.();
            }
          },
          { rootMargin: "240px 0px" },
        );
  function show(slot: HTMLElement, size: string | null) {
    if (size && empty.has(size)) size = null;
    const old = slot.querySelector<HTMLElement>("[data-size]");
    if (old && old.dataset.size === size) return;
    if (old) {
      observer?.unobserve(old);
      waiting.delete(old);
      old.remove();
    }
    slot.hidden = !size;
    if (!size) return;
    const mount = document.createElement("div");
    mount.dataset.size = size;
    if (size !== "native") mount.style.minHeight = size.split("x")[1] + "px";
    slot.append(mount);
    const load = () =>
      new Promise<void>((resolve) => {
        if (!mount.isConnected || !allowed()) {
          resolve();
          return;
        }
        const script = document.createElement("script");
        script.dataset.cfasync = "false";
        script.referrerPolicy = "origin";
        const isNative = size === "native";
        const key = isNative ? nativeKey : keys[size];
        script.src = "https://bauval.org/" + (isNative ? "21/" : "22/") + key;
        if (isNative) {
          script.async = true;
          script.fetchPriority = "high";
          const container = document.createElement("div");
          container.id = "container-" + key;
          mount.append(container);
        } else {
          const [width, height] = size.split("x").map(Number);
          Object.assign(window, {
            atOptions: { key, format: "iframe", width, height, params: {} },
          });
          script.async = false;
        }
        function collapse() {
          if (!mount.isConnected) return;
          empty.add(size!);
          mount.remove();
          slot.hidden = true;
        }
        const timeout = window.setTimeout(() => {
          resolve();
          if (!mount.isConnected) return;
          const media = [
            ...mount.querySelectorAll("iframe,img,video,canvas,svg,a"),
          ].some((el) => {
            const box = el.getBoundingClientRect();
            return (
              box.width > 10 &&
              box.height > 10 &&
              (!(el instanceof HTMLImageElement) || el.naturalWidth > 0)
            );
          });
          if (!media && !mount.innerText.trim()) collapse();
        }, 8000);
        script.onload = () => resolve();
        script.onerror = () => {
          clearTimeout(timeout);
          collapse();
          resolve();
        };
        started = true;
        mount.prepend(script);
      });
    if (size === "native") void load();
    else {
      // Defer fixed banners until visitors approach them. Their no-fill timer
      // must not expire while the visitor is still browsing the tool grid.
      const start = () => {
        pending = pending.then(load);
      };
      if (observer) {
        waiting.set(mount, start);
        observer.observe(mount);
      } else start();
    }
  }
  function sync() {
    if (!allowed()) {
      for (const slot of slots) show(slot, null);
      // Removing a script cannot undo its listeners or timers.
      if (started) location.reload();
      return;
    }
    const width = document.documentElement.clientWidth;
    show(native!, "native");
    show(
      side!,
      width >= 1200 ? (innerHeight >= 760 ? "160x600" : "160x300") : null,
    );
    show(
      bottom!,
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
  }
  window.addEventListener("preferences", sync);
  window.addEventListener("pageshow", sync);
  let timer: number;
  window.addEventListener("resize", () => {
    clearTimeout(timer);
    timer = window.setTimeout(sync, 200);
  });
  sync();
}
