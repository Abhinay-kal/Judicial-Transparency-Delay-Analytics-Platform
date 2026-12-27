export default function GlobalLoading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-live="polite">
      <div className="card animate-pulse space-y-3">
        <div className="h-7 w-56 rounded-lg bg-muted" />
        <div className="h-4 w-72 rounded-lg bg-muted" />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="card animate-pulse"><div className="h-20 rounded-lg bg-muted" /></div>
        <div className="card animate-pulse"><div className="h-20 rounded-lg bg-muted" /></div>
        <div className="card animate-pulse"><div className="h-20 rounded-lg bg-muted" /></div>
      </div>
      <div className="card animate-pulse"><div className="h-48 rounded-lg bg-muted" /></div>
    </div>
  );
}