import { publication } from "./publication";
const config = publication.docsy;
export const appName = config?.name || "Docsy";
export const appDescription =
  config?.description ||
  "Scan the code for your platform or open its official store listing.";
export const stores =
  config && config.visible !== 1
    ? []
    : [
        [
          "Google Play",
          "play.google.com",
          config?.android || import.meta.env?.PUBLIC_DOCSY_ANDROID,
        ],
        [
          "App Store",
          "apps.apple.com",
          config?.ios || import.meta.env?.PUBLIC_DOCSY_IOS,
        ],
      ].flatMap(([label, host, value]) => {
        try {
          const url = new URL(value);
          if (
            url.protocol === "https:" &&
            url.hostname === host &&
            !url.username &&
            !url.password &&
            url.pathname !== "/"
          )
            return [{ label, url: url.href }];
        } catch {}
        return [];
      });
