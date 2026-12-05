import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';

const OPTIONS = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
];

const ThemeSelector = ({ compact = false }) => {
  const { theme, setTheme } = useTheme();

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-200/80 bg-sky-50/60 dark:border-slate-800 dark:bg-slate-950/60 ${
        compact ? 'px-3.5 py-2.5' : 'p-4'
      }`}
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
          Appearance Theme
        </p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Switch PingSpace between light and dark mode
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label="Theme preference"
        className="inline-flex shrink-0 rounded-xl border border-sky-200/80 bg-white p-1 dark:border-slate-700 dark:bg-slate-900"
      >
        {OPTIONS.map((option) => {
          const active = theme === option.id;
          const Icon = option.icon;

          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setTheme(option.id)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none ${
                active
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default ThemeSelector;
