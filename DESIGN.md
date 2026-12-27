---
version: alpha
name: Pendency.in — Gazette & Docket Design System
description: Civic-editorial and judicial-ledger design system for Pendency.in, balancing brand authority on public landing pages with operational clarity in the Operations Hub.
colors:
  background: "#F7F8FA"
  surface: "#FFFFFF"
  surface-muted: "#EEF1F5"
  ink: "#0B1320"
  ink-muted: "#475569"
  border: "#DCE2EA"
  primary: "#1E3A8A"
  primary-hover: "#172E6E"
  primary-foreground: "#FFFFFF"
  accent-amber: "#B45309"
  accent-emerald: "#15803D"
  accent-crimson: "#B91C1C"
  dark-background: "#0B0F17"
  dark-surface: "#131924"
  dark-surface-muted: "#1C2433"
  dark-ink: "#F1F5F9"
  dark-ink-muted: "#94A3B8"
  dark-border: "#253042"
  dark-primary: "#60A5FA"
  dark-primary-foreground: "#0B1320"
typography:
  display-hero:
    fontFamily: "'Newsreader', Georgia, serif"
    fontSize: "clamp(2.25rem, 4vw, 3.5rem)"
    fontWeight: "500"
    lineHeight: "1.1"
    letterSpacing: "-0.02em"
  display-section:
    fontFamily: "'Newsreader', Georgia, serif"
    fontSize: "1.875rem"
    fontWeight: "500"
    lineHeight: "1.2"
    letterSpacing: "-0.015em"
  heading-ui:
    fontFamily: "'IBM Plex Sans', system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: "600"
    lineHeight: "1.35"
    letterSpacing: "-0.01em"
  body:
    fontFamily: "'IBM Plex Sans', system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: "400"
    lineHeight: "1.6"
    letterSpacing: "0em"
  mono-docket:
    fontFamily: "'IBM Plex Mono', ui-monospace, monospace"
    fontSize: "0.8125rem"
    fontWeight: "500"
    lineHeight: "1.4"
    letterSpacing: "0.01em"
    fontFeature: "'tnum' 1, 'zero' 1"
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
  2xl: "64px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.lg}"
    padding: "10px 18px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  card-ledger:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
    padding: "24px"
---

## Overview

**Pendency.in** is a public judicial accountability ledger for India. Its users span three distinct groups:
- **Citizens & Litigants:** Checking case status, hearing timelines, and filing plain-English corrections.
- **Legal Researchers & Civil Society:** Exporting versioned datasets, comparing court clearance rates, and studying adjournment baselines.
- **Investigative Journalists:** Auditing systemic bottlenecks, courtroom dormancy, and court backlog ratios.

**Surface Register Split:**
- **Brand Register (`/`):** *Design IS the product.* Communicates constitutional authority, public-record permanence, and live docket transparency.
- **Serve Register (`/hub`, `/search`, `/analytics`, `/heatmap`, `/open-data`, `/cases/[id]`, `/judges/[id]`, `/admin/*`):** *Design SERVES the product.* High-trust, fixed-scale operational clarity with complete interactive states (`hover`, `focus`, `active`, `loading`, `empty`, `error`).

## Colors

- **Gazette Indigo (`#1E3A8A` light / `#60A5FA` dark):** Authoritative institutional primary action color; replaces generic SaaS electric blue.
- **Archival Alabaster (`#F7F8FA`) & Pure Surface (`#FFFFFF`):** Crisp, neutral, non-cream daylight canvas that avoids the generic warm-beige AI default while remaining easy on the eyes for dense legal reading.
- **Semantic Status Accents:**
  - **Saffron Amber (`#B45309`):** Pending / backlog / cold-start warning.
  - **Ledger Emerald (`#15803D`):** Disposed / verified / healthy pipeline.
  - **Writ Crimson (`#B91C1C`):** Extreme delay / anomaly / failed source.

## Typography

- **Display (`Newsreader`):** Optical-size editorial serif used exclusively for the `/` hero thesis and major editorial section headings. Conveys Indian gazette and legal-journal gravitas without falling back to overused `Playfair Display` or `Fraunces`. Floor letter-spacing at `-0.02em`.
- **UI & Body (`IBM Plex Sans`):** Neutral, highly legible neo-grotesque for navigation, forms, tables, and dense analytical copy.
- **Docket & Telemetry (`IBM Plex Mono`):** Mandatory `tabular-nums` (`tnum`) for all case numbers (`ARB.P. - 1646/2026`), CNR identifiers, percentages, and KPI counts so columns align vertically.

## Layout

- **Landing Page (`/`):** Full-bleed without sidebar, max container width `1152px` (`max-w-6xl`), equal horizontal gutters (`24px`), generous vertical rhythm (`64px–80px` between screens), one clear focal point per viewport.
- **Operations Hub & App Routes:** Fixed `240px` left sidebar on desktop (`1440px`), collapsible slide-over drawer on mobile (`390px`), `max-w-6xl` content shell (`route-shell`) with consistent `24px` (`gap-6`) grid cadence.

## Elevation & Depth

- **Rule:** *Hairline border OR subtle surface shift — never ghost cards (`1px` border + heavy blurred shadow).*
- Cards use `1px solid` semantic `border` on `surface` (`#FFFFFF` / `#131924`).
- Only floating overlays (`CommandPalette`, popovers, and the `/` live docket frame) use restrained elevation (`0 8px 24px -8px rgba(11, 19, 32, 0.08)`).

## Shapes

- Disciplined legal-ledger radii: `6px` (`md`) for badges and inputs, `8px` (`lg`) for buttons and table rows, `12px` (`xl`) for cards and panels. No `32px+` pill-bloated containers.

## Components

- **Hero Signature (`/`):** An authentic **Live Cause-List Docket Sheet** (ruled ledger rows with court pill, monospace case number, filing year, status badge, and clickable deep-link into `/cases/[id]`), replacing generic macOS-window chrome.
- **KPI Strip:** 4-column metric strip (`Total Tracked Cases`, `Pending Cases`, `Disposed Cases`, `Active Courts`) with `IBM Plex Mono` `tabular-nums` figures and single-line descriptors.
- **Cold-Start / Error Banner:** Explicit status banner with automatic retry and manual **Retry now** action for sleeping backend cold starts.

## Motion

- **Restraint:** GPU-composited properties only (`transform`, `opacity`). Zero `transition: all`.
- **Press Feedback (`.btn-press`):** `transform: scale(0.97)` on `:active` with `160ms cubic-bezier(0.23, 1, 0.32, 1)`.
- **Hover Gating:** Hover lifts/highlights gated inside `@media (hover: hover) and (pointer: fine)`.
- **Accessibility:** Respect `@media (prefers-reduced-motion: reduce)` across all transitions and animations; zero animation on keyboard-triggered modals (`⌘K`).

## Do's and Don'ts

- **Do:** Use `Newsreader` for editorial thesis headings on `/` and `IBM Plex Mono` (`tabular-nums`) for every case number and metric.
- **Do:** Keep `/` free of eyebrow pill clutter (`Public Judiciary Ledger · India` should be plain typographic metadata, not a rounded chip) and macOS window-dot chrome.
- **Don't:** Use cream/sand backgrounds, purple-blue gradients, emoji icons in UI chrome, nested cards inside cards, or `transition-all`.
- **Don't:** Alter backend APIs, database schemas, route URLs, or existing business logic.
