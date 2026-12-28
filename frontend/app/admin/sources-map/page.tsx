import Link from "next/link";
import { IndiaSourcesMap } from "@/components/admin/IndiaSourcesMap";

export default function AdminSourcesMapPage() {
  return (
    <div className="route-shell space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-widest text-primary">
            Ingestion Diagnostics
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
            India Sources Health Map
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Click any pinned court to open its official portal in a new tab. Hover a pin to inspect and click-to-copy collection errors.
          </p>
        </div>

        <Link
          href="/admin/population"
          className="btn-press rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted"
        >
          Manage Population Runs &rarr;
        </Link>
      </div>

      <IndiaSourcesMap />
    </div>
  );
}
