export function PageHeader({ eyebrow, title, description, action }) {
  return (
    <header className="dashboard-enter flex flex-col gap-4 rounded-lg border border-white/10 bg-white/[0.055] p-4 backdrop-blur-xl md:flex-row md:items-center md:justify-between">
      <div className="max-w-3xl">
        {eyebrow ? (
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-sky-300/80">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="mt-1 text-2xl font-semibold text-white sm:text-3xl">{title}</h1>
        {description ? <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}
