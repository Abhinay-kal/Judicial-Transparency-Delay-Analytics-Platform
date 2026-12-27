import Link from "next/link";

import { getJSON } from "@/components/api";

type DatasetItem = {
  dataset_id: string;
  name: string;
  description: string;
  version: string;
  update_frequency: string;
  privacy_classification: string;
  license: string;
  recommended_citation: string;
};

type CatalogResponse = {
  items: DatasetItem[];
  count: number;
};

type SearchParams = {
  state?: string;
  court?: string;
  case_type?: string;
  date_from?: string;
  date_to?: string;
  status?: string;
  importance_score?: string;
  max_rows?: string;
};

function buildDownloadUrl(datasetId: string, format: string, searchParams: SearchParams): string {
  const params = new URLSearchParams();
  params.set("format", format);

  const keys: Array<keyof SearchParams> = [
    "state",
    "court",
    "case_type",
    "date_from",
    "date_to",
    "status",
    "importance_score",
    "max_rows",
  ];

  for (const key of keys) {
    const value = searchParams[key];
    if (value && value.trim()) {
      params.set(key, value.trim());
    }
  }

  return `/api/v1/datasets/${datasetId}/download?${params.toString()}`;
}

export default async function OpenDataPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const filters = await searchParams;
  const catalog = await getJSON<CatalogResponse>("/datasets").catch(() => ({ items: [], count: 0 }));

  return (
    <div className="route-shell space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Open Data Catalog</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Download machine-readable datasets from Court Case Delay &amp; Justice Tracker with reproducible versions,
          data dictionaries, and privacy safeguards.
        </p>
      </header>

      <section className="card space-y-4">
        <h2 className="text-base font-semibold text-foreground">Filter Interface</h2>
        <form className="grid gap-3 md:grid-cols-4" method="GET">
          <input name="state" defaultValue={filters.state} placeholder="State" className="rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring" />
          <input name="court" defaultValue={filters.court} placeholder="Court" className="rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring" />
          <input name="case_type" defaultValue={filters.case_type} placeholder="Case Type" className="rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring" />
          <input name="status" defaultValue={filters.status} placeholder="Status" className="rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring" />
          <input name="date_from" defaultValue={filters.date_from} type="date" className="rounded-lg border border-input bg-background px-3 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" />
          <input name="date_to" defaultValue={filters.date_to} type="date" className="rounded-lg border border-input bg-background px-3 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" />
          <input
            name="importance_score"
            defaultValue={filters.importance_score}
            placeholder="Min Importance (0-1)"
            className="rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <input
            name="max_rows"
            defaultValue={filters.max_rows ?? "100000"}
            placeholder="Max Rows"
            className="rounded-lg border border-input bg-background px-3 py-2 font-mono text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <button className="btn-press rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors">Apply Filters</button>
        </form>
      </section>

      <section className="grid gap-4">
        {catalog.items.map((dataset) => (
          <article key={dataset.dataset_id} className="card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-foreground">{dataset.name}</h3>
              <span className="rounded-md border border-border bg-muted px-2.5 py-0.5 font-mono text-xs uppercase tracking-wide text-muted-foreground">v{dataset.version}</span>
            </div>
            <p className="text-sm text-muted-foreground">{dataset.description}</p>
            <div className="grid gap-2 text-xs text-muted-foreground md:grid-cols-3">
              <div>
                <strong className="text-foreground">Update:</strong> {dataset.update_frequency}
              </div>
              <div>
                <strong className="text-foreground">Privacy:</strong> {dataset.privacy_classification}
              </div>
              <div>
                <strong className="text-foreground">License:</strong> {dataset.license}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-medium">
              <a className="btn-press rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:bg-primary/90 transition-colors" href={buildDownloadUrl(dataset.dataset_id, "csv", filters)}>
                Download CSV
              </a>
              <a className="btn-press rounded-lg bg-secondary px-3 py-2 text-secondary-foreground hover:bg-secondary/80 transition-colors" href={buildDownloadUrl(dataset.dataset_id, "json", filters)}>
                Download JSON
              </a>
              <a className="btn-press rounded-lg bg-foreground px-3 py-2 text-background hover:opacity-90 transition-opacity" href={buildDownloadUrl(dataset.dataset_id, "parquet", filters)}>
                Download Parquet
              </a>
              <a className="btn-press rounded-lg border border-border bg-background px-3 py-2 text-foreground hover:bg-muted/60 transition-colors" href={buildDownloadUrl(dataset.dataset_id, "ndjson", filters)}>
                Stream NDJSON
              </a>
              <a className="btn-press rounded-lg border border-border bg-background px-3 py-2 text-foreground hover:bg-muted/60 transition-colors" href={`/api/v1/datasets/${dataset.dataset_id}/schema`}>
                Schema
              </a>
              <a className="btn-press rounded-lg border border-border bg-background px-3 py-2 text-foreground hover:bg-muted/60 transition-colors" href={`/api/v1/datasets/${dataset.dataset_id}`}>
                Documentation
              </a>
            </div>
            <p className="text-xs text-muted-foreground">Recommended citation: {dataset.recommended_citation}</p>
          </article>
        ))}
        {catalog.count === 0 ? <div className="card text-sm text-muted-foreground">No datasets available at this time.</div> : null}
      </section>

      <footer className="card text-sm text-muted-foreground">
        Need reproducible snapshots? Use versioned endpoints like
        <span className="mx-1 font-mono text-foreground">/api/v1/datasets/case_metadata/v/1.0.0</span>
        and cite retrieval dates in published work.
      </footer>

      <div>
        <Link href="/hub" className="text-sm font-medium text-primary hover:underline">
          &larr; Back to Operations Hub
        </Link>
      </div>
    </div>
  );
}
