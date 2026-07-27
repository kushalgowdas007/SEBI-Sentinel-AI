export function DashboardCard({ children, className = "" }) {
  return (
    <section className={`dashboard-card ${className}`}>
      {children}
    </section>
  );
}

export function CardHeader({ title, action, eyebrow }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-4">
      <div>
        {eyebrow ? (
          <p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-sky-300/80">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="text-sm font-semibold text-slate-50">{title}</h2>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
