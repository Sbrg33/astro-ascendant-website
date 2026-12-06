import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
} from "@tanstack/react-router";
import appCss from "@/styles/app.css?url";
import { RootProvider } from "fumadocs-ui/provider/tanstack";
import favicon from "../../assets/brand/favicon.svg";
import alloLatin from "../../assets/fonts/allo/allo-latin.woff2?url";
import { siteName, siteUrl } from "@/lib/shared";

export const Route = createRootRoute({
  head: ({ matches }) => {
    // Canonical is the prerendered, extensionless URL form of the leaf route.
    const pathname = matches[matches.length - 1]?.pathname ?? "/";
    const bare = pathname.replace(/^\/+/, "").replace(/\/+$/, "");
    const canonical = bare === "" ? siteUrl : `${siteUrl}/${bare}`;

    return {
      meta: [
        {
          charSet: "utf-8",
        },
        {
          name: "viewport",
          content: "width=device-width, initial-scale=1",
        },
        {
          title: siteName,
        },
        {
          name: "description",
          content:
            "Vedic and KP horoscope calculator built on the open-source Ascendant library (AGPL-3.0).",
        },
        {
          property: "og:type",
          content: "website",
        },
        {
          property: "og:site_name",
          content: siteName,
        },
        {
          property: "og:url",
          content: canonical,
        },
        {
          property: "og:title",
          content: `${siteName} - Vedic and KP horoscope calculator`,
        },
        {
          property: "og:description",
          content:
            "Vedic and KP horoscope calculator built on the open-source Ascendant library (AGPL-3.0).",
        },
        {
          property: "og:image",
          content: `${siteUrl}/og.png`,
        },
        {
          property: "og:image:width",
          content: "1200",
        },
        {
          property: "og:image:height",
          content: "630",
        },
        {
          property: "og:image:alt",
          content: `${siteName}: Vedic and KP horoscope calculator`,
        },
        {
          name: "twitter:card",
          content: "summary_large_image",
        },
        {
          name: "twitter:image",
          content: `${siteUrl}/og.png`,
        },
      ],
      links: [
        { rel: "canonical", href: canonical },
        // Every page sets text in Allo's Latin cut; fetch it alongside the
        // stylesheet instead of after it. Fonts are always fetched in CORS
        // mode, so the preload must be too or the browser fetches it twice.
        {
          rel: "preload",
          href: alloLatin,
          as: "font",
          type: "font/woff2",
          crossOrigin: "anonymous",
        },
        { rel: "stylesheet", href: appCss },
        { rel: "icon", type: "image/svg+xml", href: favicon },
      ],
    };
  },
  component: RootComponent,
});

function RootComponent() {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body className="flex flex-col min-h-screen">
        <RootProvider>
          <Outlet />
        </RootProvider>
        <Scripts />
      </body>
    </html>
  );
}
