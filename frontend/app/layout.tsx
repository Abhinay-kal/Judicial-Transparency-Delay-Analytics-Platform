import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { Providers } from "./providers";
import { CommandPalette } from "../components/CommandPalette";
import { TourGuide } from "../components/TourGuide";
import { ThemeToggle } from "../components/ThemeToggle";
import { LiveTicker } from "../components/LiveTicker";
import Watchlist from "../components/Watchlist";
import { LegalCopilot } from "@/components/LegalCopilot";
import { WorkspaceManager } from "@/components/WorkspaceManager";
import { ReportBuilder } from "@/components/ReportBuilder";
import CollaborationPanel from "@/components/CollaborationPanel";
import { AnalyticsFilterProvider } from "@/components/analytics/AnalyticsFilterContext";
import AccessibilityMenu from "@/components/AccessibilityMenu";
import FocusModeToggle from "@/components/FocusModeToggle";
import { PlainEnglishToggle } from "@/components/PlainEnglishToggle";

import { Toaster } from "sonner";

export const metadata: Metadata = {
  metadataBase: new URL("https://pendency.in"),
  title: {
    default: "Pendency.in — Court Case Delay & Justice Tracker - India",
    template: "%s | Pendency.in",
  },
  description: "Public accountability platform for Indian judicial delay metrics, case timelines, and disposal tracking.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Pendency.in — Court Case Delay & Justice Tracker - India",
    description: "Public accountability platform for Indian judicial delay metrics, case timelines, and disposal tracking.",
    url: "https://pendency.in",
    siteName: "Pendency.in",
    locale: "en_IN",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-body">
        <Providers>
          <Toaster richColors position="top-right" />
          <AnalyticsFilterProvider>
          <div className="flex h-screen overflow-hidden bg-white dark:bg-gray-950 transition-colors duration-200">
            {/* Sidebar */}
            <aside className="w-64 flex-shrink-0 border-r border-ink/10 dark:border-white/10 bg-gray-50 dark:bg-gray-900 hidden md:flex flex-col">
              <div className="p-4 border-b border-ink/10 dark:border-white/10 flex flex-col">
                <h1 className="text-xl font-bold bg-gradient-to-r from-ocean to-indigo-600 bg-clip-text text-transparent">
                  Pendency.in
                </h1>
                <span className="text-[11px] font-medium text-ink/60 dark:text-white/60">
                  Judiciary Accountability · India
                </span>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                <nav className="space-y-2 text-sm font-medium">
                  <Link href="/hub" className="flex items-center gap-3 px-3 py-2 text-ink dark:text-white bg-white dark:bg-gray-800 rounded-md shadow-sm border border-ink/10 dark:border-white/10">
                    <span className="h-4 w-4 rounded-full bg-ocean/20 flex items-center justify-center">
                       <div className="h-2 w-2 rounded-full bg-ocean" />
                    </span>
                    Analytics Hub
                  </Link>
                  <Link href="/search" className="flex items-center gap-3 px-3 py-2 text-ink/70 dark:text-white/70 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors">
                    Case Search
                  </Link>
                  <Link href="/analytics" className="flex items-center gap-3 px-3 py-2 text-ink/70 dark:text-white/70 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors">
                    Delay Analytics
                  </Link>
                  <Link href="/delay-detection" className="flex items-center gap-3 px-3 py-2 text-ink/70 dark:text-white/70 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors">
                    Delay Detection
                  </Link>
                  <Link href="/heatmap" className="flex items-center gap-3 px-3 py-2 text-ink/70 dark:text-white/70 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors">
                    Court Heatmap
                  </Link>
                  <Link href="/corrections" className="flex items-center gap-3 px-3 py-2 text-ink/70 dark:text-white/70 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors">
                    Data Correction
                  </Link>
                  <Link href="/open-data" className="flex items-center gap-3 px-3 py-2 text-ink/70 dark:text-white/70 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors">
                    Open Data
                  </Link>
                </nav>
                <PlainEnglishToggle />
              </div>
            </aside>
            
            {/* Main Content */}
            <main className="flex-1 flex flex-col min-w-0 relative overflow-y-auto p-4 md:p-6 lg:p-8">
              {children}
              <CommandPalette />
              <TourGuide />
              <LegalCopilot />
              <WorkspaceManager />
              <ReportBuilder />
              <CollaborationPanel />
              <AccessibilityMenu />
              <FocusModeToggle />
            </main>
          </div>
        </AnalyticsFilterProvider>
        </Providers>
      </body>
    </html>
  );
}
