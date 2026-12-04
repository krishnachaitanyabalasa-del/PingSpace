const VARIANTS = {
  success: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  warning: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  error: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  neutral: 'border-slate-700 bg-slate-800/70 text-slate-300',
};

const DOT_VARIANTS = {
  success: 'bg-emerald-400',
  warning: 'bg-amber-400',
  error: 'bg-rose-400',
  neutral: 'bg-slate-400',
};

const StatusBadge = ({ status = 'neutral', label }) => {
  const style = VARIANTS[status] || VARIANTS.neutral;
  const dotStyle = DOT_VARIANTS[status] || DOT_VARIANTS.neutral;

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${style}`}
    >
      <span className={`h-2 w-2 rounded-full ${dotStyle}`} />
      {label}
    </span>
  );
};

export default StatusBadge;
