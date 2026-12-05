import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Database,
  RefreshCw,
  Server,
  ShieldCheck,
} from 'lucide-react';
import { probeNotFoundError } from '@/api/healthApi';
import StatusBadge from '@/components/StatusBadge';
import { useHealthCheck } from '@/hooks/useHealthCheck';

const HomePage = () => {
  const { health, error, loading, latencyMs, refresh } = useHealthCheck();
  const [errorProbe, setErrorProbe] = useState(null);
  const [probingError, setProbingError] = useState(false);

  const apiConnected = Boolean(health && !error);
  const dbState = health?.database?.state || 'disconnected';
  const dbConnected = dbState === 'connected';

  const handleProbeError = async () => {
    setProbingError(true);
    setErrorProbe(null);
    try {
      await probeNotFoundError();
    } catch (normalizedError) {
      setErrorProbe(normalizedError);
    } finally {
      setProbingError(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <section className="rounded-3xl border border-sky-200/80 bg-white/95 p-5 shadow-lg shadow-sky-900/5 sm:p-8 dark:border-slate-800 dark:bg-slate-900/95 dark:shadow-black/30">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-wider text-sky-600 uppercase dark:text-sky-400">
              System Diagnostics
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              PingSpace API &amp; Database Status
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              Live connectivity diagnostics for the Express.js + Mongoose backend and Vite proxy.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={refresh}
              disabled={loading}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Ping API
            </button>

            <button
              type="button"
              onClick={handleProbeError}
              disabled={probingError}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 text-sm font-semibold text-sky-800 transition hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Test Error Handler
            </button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:gap-5 md:grid-cols-3">
        <div className="rounded-3xl border border-sky-200/80 bg-white/95 p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center justify-between gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
              <Server className="h-5 w-5" />
            </span>
            <StatusBadge
              status={loading ? 'neutral' : apiConnected ? 'success' : 'error'}
              label={loading ? 'Checking...' : apiConnected ? 'Connected' : 'Offline'}
            />
          </div>
          <h2 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-white">
            Express API Server
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {apiConnected
              ? `Environment: ${health.environment} • Uptime: ${health.uptimeSeconds}s`
              : error?.message || 'Waiting for backend response'}
          </p>
        </div>

        <div className="rounded-3xl border border-sky-200/80 bg-white/95 p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center justify-between gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
              <Database className="h-5 w-5" />
            </span>
            <StatusBadge
              status={dbConnected ? 'success' : 'warning'}
              label={dbState}
            />
          </div>
          <h2 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-white">
            MongoDB &amp; Mongoose
          </h2>
          <p className="mt-1 break-words text-sm text-slate-500 dark:text-slate-400">
            {dbConnected
              ? `Database: ${health.database.name} (${health.database.host})`
              : 'Configure MONGODB_URI or start local MongoDB instance.'}
          </p>
        </div>

        <div className="rounded-3xl border border-sky-200/80 bg-white/95 p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center justify-between gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
              <Activity className="h-5 w-5" />
            </span>
            <StatusBadge
              status={latencyMs !== null ? 'success' : 'neutral'}
              label={latencyMs !== null ? `${latencyMs} ms` : 'N/A'}
            />
          </div>
          <h2 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-white">
            Proxy &amp; Latency
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Axios client routed via Vite proxy ({import.meta.env.VITE_API_BASE_URL || '/api/v1'}).
          </p>
        </div>
      </section>

      {error && (
        <section className="rounded-2xl border border-rose-200 bg-rose-50 p-5 dark:border-rose-500/30 dark:bg-rose-950/40">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
            <div>
              <h3 className="text-sm font-semibold text-rose-800 dark:text-rose-200">
                API Communication Error ({error.code})
              </h3>
              <p className="mt-1 text-sm text-rose-700 dark:text-rose-300">{error.message}</p>
            </div>
          </div>
        </section>
      )}

      {errorProbe && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-500/30 dark:bg-amber-950/40">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="space-y-1 text-sm">
              <h3 className="font-semibold text-amber-900 dark:text-amber-200">
                Centralized Error Handler Verified
              </h3>
              <p className="text-amber-800 dark:text-amber-300">
                Status{' '}
                <code className="rounded bg-white px-1.5 py-0.5 dark:bg-slate-900">
                  {errorProbe.statusCode}
                </code>{' '}
                • Code{' '}
                <code className="rounded bg-white px-1.5 py-0.5 dark:bg-slate-900">
                  {errorProbe.code}
                </code>{' '}
                • Message: {errorProbe.message}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default HomePage;
