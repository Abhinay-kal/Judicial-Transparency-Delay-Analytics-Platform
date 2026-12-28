"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  ClockAlert,
  Database,
  FileEdit,
  LayoutDashboard,
  Map as MapIcon,
  MapPin,
  Menu,
  Search,
  ServerCog,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { PlainEnglishToggle } from "./PlainEnglishToggle";

const NAV_ITEMS = [
  { href: "/hub", label: "Operations Hub", icon: LayoutDashboard },
  { href: "/search", label: "Case Search", icon: Search },
  { href: "/analytics", label: "Delay Analytics", icon: BarChart3 },
  { href: "/delay-detection", label: "Delay Detection", icon: ClockAlert },
  { href: "/heatmap", label: "Court Heatmap", icon: MapIcon },
  { href: "/open-data", label: "Open Data", icon: Database },
  { href: "/corrections", label: "Data Correction", icon: FileEdit },
  { href: "/admin/population", label: "Ingestion Runs", icon: ServerCog },
  { href: "/admin/sources-map", label: "Sources Map", icon: MapPin },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [utilsOpen, setUtilsOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const utilsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!utilsOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (utilsRef.current && !utilsRef.current.contains(e.target as Node)) {
        setUtilsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setUtilsOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [utilsOpen]);

  const toggleClass = (cls: string, next: boolean, setter: (v: boolean) => void) => {
    setter(next);
    document.documentElement.classList.toggle(cls, next);
  };

  if (pathname === "/") {
    return <>{children}</>;
  }

  const activeNav = NAV_ITEMS.find(
    (item) => pathname === item.href || (item.href !== "/hub" && pathname?.startsWith(item.href))
  );

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="border-b border-border px-4 py-4">
        <Link href="/hub" className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-ocean text-white">
            <Activity className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-semibold tracking-tight text-foreground">Pendency.in</p>
            <p className="text-[11px] text-muted-foreground">Judiciary Accountability</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href || (item.href !== "/hub" && pathname?.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`btn-press flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
                isActive
                  ? "bg-card text-foreground shadow-sm border border-border"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground border border-transparent"
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${isActive ? "text-ocean" : ""}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-3">
        <PlainEnglishToggle />
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 flex-shrink-0 border-r border-border bg-card/60 md:flex md:flex-col">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm md:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="drawer-panel h-full w-64 border-r border-border bg-card shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-end px-3 pt-3">
              <button
                onClick={() => setMobileOpen(false)}
                className="btn-press rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Close navigation menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 flex-shrink-0 items-center justify-between gap-3 border-b border-border bg-card/80 px-4 backdrop-blur-sm md:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="btn-press rounded-md border border-border bg-background p-1.5 text-muted-foreground hover:text-foreground md:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium text-foreground">
                {activeNav?.label ?? "Judicial Tracker"}
              </span>
              <span className="hidden text-xs text-muted-foreground sm:inline">
                / Live Public Record
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event("open-command-palette"))}
              className="btn-press flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground sm:w-56"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search cases or jump...</span>
              <kbd className="ml-auto hidden rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium sm:inline-block">
                ⌘K
              </kbd>
            </button>

            <div className="relative" ref={utilsRef}>
              <button
                type="button"
                onClick={() => setUtilsOpen((v) => !v)}
                className="btn-press rounded-lg border border-border bg-background p-2 text-muted-foreground hover:text-foreground"
                aria-label="Display & accessibility settings"
                aria-expanded={utilsOpen}
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>

              {utilsOpen && (
                <div
                  className="popover-surface absolute right-0 top-11 z-40 w-64 rounded-xl border border-border bg-card p-3 shadow-lg"
                  style={{ "--transform-origin": "top right" } as React.CSSProperties}
                >
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Display &amp; Reading
                  </p>
                  <div className="space-y-1.5 text-xs">
                    <label className="flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 hover:bg-muted">
                      <span>Focus Mode (Hide Sidebar)</span>
                      <input
                        type="checkbox"
                        checked={focusMode}
                        onChange={(e) => toggleClass("a11y-focus-mode", e.target.checked, setFocusMode)}
                        className="accent-ocean"
                      />
                    </label>
                    <label className="flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 hover:bg-muted">
                      <span>Large Text (110%)</span>
                      <input
                        type="checkbox"
                        checked={largeText}
                        onChange={(e) => toggleClass("a11y-large-text", e.target.checked, setLargeText)}
                        className="accent-ocean"
                      />
                    </label>
                    <label className="flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 hover:bg-muted">
                      <span>High Contrast</span>
                      <input
                        type="checkbox"
                        checked={highContrast}
                        onChange={(e) =>
                          toggleClass("a11y-high-contrast", e.target.checked, setHighContrast)
                        }
                        className="accent-ocean"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            <ThemeToggle />
          </div>
        </header>

        <main className="relative flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
