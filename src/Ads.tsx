import { useState, useEffect, useRef } from "react";
import { preferences } from "./consent";
type Creative = {
  placement: string;
  title: string;
  href: string;
  device: string;
  included: string;
  excluded: string;
  allocation: number;
  dimensions: string;
};
let request: Promise<Creative[]> | undefined;
const sample = Math.random() * 100;
function load() {
  if (!request)
    request = fetch("/api/sponsor", { credentials: "omit", cache: "no-store" })
      .then((r) => (r.status === 200 ? r.json() : []))
      .catch(() => []);
  return request!;
}
const downloadKey = "2907b7b4abdab55a5db9a3f63d287e2b";
export function DownloadAd({
  active,
  onAdClick,
}: {
  active: boolean;
  onAdClick: () => void;
}) {
  const mount = useRef<HTMLDivElement>(null);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!active || !mount.current) return;
    let adFocused = false;
    const focus = () => {
      adFocused = true;
    };
    const blur = () => {
      if (!adFocused) return;
      onAdClick();
      adFocused = false;
    };
    const slot = mount.current;
    window.addEventListener("blur", blur);
    const attach = () => {
      for (const iframe of slot.querySelectorAll("iframe"))
        iframe.addEventListener("focus", focus);
    };
    attach();
    const observer = new MutationObserver(attach);
    observer.observe(slot, { childList: true, subtree: true });
    const p = preferences();
    if (
      !p.advertising ||
      !p.personalized ||
      (navigator as Navigator & { globalPrivacyControl?: boolean })
        .globalPrivacyControl
    ) {
      setMessage(
        "Enable advertising and personalized advertising in Cookie preferences to show this ad.",
      );
      return;
    }
    setMessage("");
    const timer = window.setTimeout(() => {
      const dialog = slot.closest("dialog");
      if (!slot.isConnected || (dialog && !dialog.open)) return;
      slot.replaceChildren();
      const script = document.createElement("script");
      script.dataset.cfasync = "false";
      script.referrerPolicy = "origin";
      script.src = "https://bauval.org/22/" + downloadKey;
      script.async = false;
      Object.assign(window, {
        atOptions: {
          key: downloadKey,
          format: "iframe",
          width: 300,
          height: 250,
          params: {},
        },
      });
      slot.append(script);
    }, 0);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("blur", blur);
      observer.disconnect();
      for (const iframe of slot.querySelectorAll("iframe"))
        iframe.removeEventListener("focus", focus);
      if (slot.isConnected) slot.replaceChildren();
    };
  }, [active, onAdClick]);
  return (
    <div className="download-provider-ad">
      <small>Advertisement</small>
      <div ref={mount} />
      {message && <p>{message}</p>}
    </div>
  );
}
export function ResponsiveAd({ slot }: { slot: string }) {
  const [ad, set] = useState<Creative>();
  useEffect(() => {
    if (import.meta.env.PUBLIC_SPONSORS !== "true") return;
    let live = true;
    function update() {
      set(undefined);
      if (
        !preferences().advertising ||
        (navigator as Navigator & { globalPrivacyControl?: boolean })
          .globalPrivacyControl
      ) {
        request = undefined;
        return;
      }
      load().then((rows) => {
        if (!live || !preferences().advertising || !Array.isArray(rows)) return;
        const page = location.pathname.replace(/\/$/, "") || "/";
        const device = matchMedia("(max-width:760px)").matches
          ? "mobile"
          : "desktop";
        const matches = rows.filter(
          (row) =>
            row.placement === slot &&
            (row.placement === "download" ||
              (page === "/"
                ? row.placement.startsWith("home-") ||
                  (row.placement === "mobile" && device === "mobile")
                : row.placement.startsWith("guide-"))) &&
            sample < row.allocation &&
            (!row.included ||
              row.included
                .split(",")
                .map((x) => x.trim())
                .includes(page)) &&
            !row.excluded
              .split(",")
              .map((x) => x.trim())
              .includes(page) &&
            (row.device === "all" || row.device === device) &&
            /^https:\/\//.test(row.href),
        );
        set(matches[Math.floor(Math.random() * matches.length)]);
      });
    }
    update();
    window.addEventListener("preferences", update);
    return () => {
      live = false;
      window.removeEventListener("preferences", update);
    };
  }, [slot]);
  if (!ad) return null;
  const [width, height] = ad.dimensions.split("x").map(Number);
  return (
    <aside
      className="sponsor"
      style={{ maxWidth: width || 728, minHeight: height || 90 }}
    >
      <small>Advertisement</small>
      <a href={ad.href} rel="sponsored noopener noreferrer" target="_blank">
        {ad.title}
      </a>
    </aside>
  );
}
export {
  ResponsiveAd as HeaderAd,
  ResponsiveAd as SidebarAd,
  ResponsiveAd as FooterAd,
  ResponsiveAd as InlineAd,
  ResponsiveAd as ToolGridAd,
  ResponsiveAd as ArticleAd,
  ResponsiveAd as MobileAd,
  ResponsiveAd as NativeAd,
  ResponsiveAd as SponsorAd,
};
