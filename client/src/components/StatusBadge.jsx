const VARIANTS = {
  success:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300',
  warning:
    'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300',
  error:
    'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300',
  neutral:
    'border-sky-200 bg-sky-50 text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300',
};

const DOT_VARIANTS = {
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  error: 'bg-rose-500',
  neutral: 'bg-sky-500',
};

const StatusBadge = ({ status = 'neutral', label }) => {
  const style = VARIANTS[status] || VARIANTS.neutral;
  const dotStyle = DOT_VARIANTS[status] || DOT_VARIANTS.neutral;

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${style}`}
    >
      <span className={`h-2 w-2 rounded-full ${dotStyle}`} />
      {label}
    </span>
  );
};

export default StatusBadge;
