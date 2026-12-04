import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';

const TOAST_STYLES = {
  success: {
    container: 'border-emerald-200 bg-white/95 shadow-sky-950/10',
    iconWrap: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200',
    accent: 'bg-emerald-500',
    Icon: CheckCircle2,
  },
  error: {
    container: 'border-rose-200 bg-white/95 shadow-sky-950/10',
    iconWrap: 'bg-rose-50 text-rose-600 ring-1 ring-rose-200',
    accent: 'bg-rose-500',
    Icon: XCircle,
  },
  warning: {
    container: 'border-amber-200 bg-white/95 shadow-sky-950/10',
    iconWrap: 'bg-amber-50 text-amber-600 ring-1 ring-amber-200',
    accent: 'bg-amber-500',
    Icon: AlertTriangle,
  },
  info: {
    container: 'border-sky-200 bg-white/95 shadow-sky-950/10',
    iconWrap: 'bg-sky-50 text-sky-600 ring-1 ring-sky-200',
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
      className="pointer-events-none fixed top-4 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 sm:top-5 sm:right-5"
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
              <p className="text-sm font-semibold text-slate-900">{item.title}</p>
              {item.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  {item.description}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => onDismiss(item.id)}
              aria-label="Dismiss notification"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-sky-50 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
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
