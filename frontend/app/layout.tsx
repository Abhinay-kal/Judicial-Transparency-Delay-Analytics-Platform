import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { AppShell } from "@/components/AppShell";
import { CommandPalette } from "@/components/CommandPalette";
import { AnalyticsFilterProvider } from "@/components/analytics/AnalyticsFilterContext";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  metadataBase: new URL("https://pendency.in"),
  title: {
    default: "Pendency.in — Court Case Delay & Justice Tracker - India",
    template: "%s | Pendency.in",
  },
  description:
    "Public accountability platform for Indian judicial delay metrics, case timelines, and disposal tracking.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Pendency.in — Court Case Delay & Justice Tracker - India",
    description:
      "Public accountability platform for Indian judicial delay metrics, case timelines, and disposal tracking.",
    url: "https://pendency.in",
    siteName: "Pendency.in",
    locale: "en_IN",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans">
        <Providers>
          <Toaster richColors position="top-right" />
          <AnalyticsFilterProvider>
            <AppShell>{children}</AppShell>
            <CommandPalette />
          </AnalyticsFilterProvider>
        </Providers>
      </body>
    </html>
  );
}
