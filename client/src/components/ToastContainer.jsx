import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';

const TOAST_STYLES = {
  success: {
    container:
      'border-emerald-200 bg-white/95 shadow-sky-950/10 dark:border-emerald-500/30 dark:bg-slate-900/95 dark:shadow-black/40',
    iconWrap:
      'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/30',
    accent: 'bg-emerald-500',
    Icon: CheckCircle2,
  },
  error: {
    container:
      'border-rose-200 bg-white/95 shadow-sky-950/10 dark:border-rose-500/30 dark:bg-slate-900/95 dark:shadow-black/40',
    iconWrap:
      'bg-rose-50 text-rose-600 ring-1 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:ring-rose-500/30',
    accent: 'bg-rose-500',
    Icon: XCircle,
  },
  warning: {
    container:
      'border-amber-200 bg-white/95 shadow-sky-950/10 dark:border-amber-500/30 dark:bg-slate-900/95 dark:shadow-black/40',
    iconWrap:
      'bg-amber-50 text-amber-600 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:ring-amber-500/30',
    accent: 'bg-amber-500',
    Icon: AlertTriangle,
  },
  info: {
    container:
      'border-sky-200 bg-white/95 shadow-sky-950/10 dark:border-slate-700 dark:bg-slate-900/95 dark:shadow-black/40',
    iconWrap:
      'bg-sky-50 text-sky-600 ring-1 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-400 dark:ring-sky-500/30',
    accent: 'bg-sky-500',
    Icon: Info,
  },
};

const ToastContainer = ({ toasts, onDismiss }) => {
  if (!toasts.length) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed top-3 right-3 z-50 flex w-[calc(100vw-1.5rem)] max-w-sm flex-col gap-2.5 sm:top-5 sm:right-5"
    >
      {toasts.map((item) => {
        const style = TOAST_STYLES[item.type] || TOAST_STYLES.info;
        const { Icon } = style;

        return (
          <div
            key={item.id}
            role="status"
            className={`animate-ps-toast pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-2xl border p-3.5 shadow-lg backdrop-blur-md ${style.container}`}
          >
            <span className={`absolute top-0 bottom-0 left-0 w-1 ${style.accent}`} />

            <span
              className={`ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${style.iconWrap}`}
            >
              <Icon className="h-4 w-4" />
            </span>

            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {item.title}
              </p>
              {item.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {item.description}
                </p>
              )}
              {typeof item.onAction === 'function' && (
                <button
                  type="button"
                  onClick={() => {
                    item.onAction();
                    onDismiss(item.id);
                  }}
                  className="mt-1.5 inline-flex items-center rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700 ring-1 ring-sky-200 transition hover:bg-sky-100 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30 dark:hover:bg-sky-500/25"
                >
                  {item.actionLabel || 'View'}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => onDismiss(item.id)}
              aria-label="Dismiss notification"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-sky-50 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default ToastContainer;
