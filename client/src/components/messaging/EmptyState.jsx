const EmptyState = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  compact = false,
}) => (
  <div
    className={`flex flex-col items-center justify-center text-center ${
      compact ? 'px-4 py-8' : 'px-6 py-12'
    }`}
  >
    {Icon && (
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100/90 text-sky-600 ring-1 ring-sky-200/80 dark:bg-sky-500/15 dark:text-sky-400 dark:ring-sky-500/30">
        <Icon className="h-5 w-5" />
      </div>
    )}
    <h3 className="mt-3.5 font-display text-sm font-semibold text-slate-900 dark:text-white">
      {title}
    </h3>
    {description && (
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        {description}
      </p>
    )}
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none dark:focus-visible:ring-offset-slate-900"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export default EmptyState;
