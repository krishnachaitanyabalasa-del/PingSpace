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
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-wider text-indigo-400 uppercase">
              Project Foundation
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-white">
              PingSpace Workspace Ready
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
              React + Vite + Tailwind CSS frontend connected to an Express.js +
              Mongoose backend with centralized error handling and environment
              configuration.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={refresh}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Ping API
            </button>

            <button
              type="button"
              onClick={handleProbeError}
              disabled={probingError}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              Test Error Handler
            </button>
          </div>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
              <Server className="h-5 w-5" />
            </span>
            <StatusBadge
              status={loading ? 'neutral' : apiConnected ? 'success' : 'error'}
              label={loading ? 'Checking...' : apiConnected ? 'Connected' : 'Offline'}
            />
          </div>
          <h2 className="mt-4 text-base font-semibold text-white">
            Express API Server
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            {apiConnected
              ? `Environment: ${health.environment} • Uptime: ${health.uptimeSeconds}s`
              : error?.message || 'Waiting for backend response'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
              <Database className="h-5 w-5" />
            </span>
            <StatusBadge
              status={dbConnected ? 'success' : 'warning'}
              label={dbState}
            />
          </div>
          <h2 className="mt-4 text-base font-semibold text-white">
            MongoDB & Mongoose
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            {dbConnected
              ? `Database: ${health.database.name} (${health.database.host})`
              : 'Configure MONGODB_URI or start local MongoDB instance.'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-400">
              <Activity className="h-5 w-5" />
            </span>
            <StatusBadge
              status={latencyMs !== null ? 'success' : 'neutral'}
              label={latencyMs !== null ? `${latencyMs} ms` : 'N/A'}
            />
          </div>
          <h2 className="mt-4 text-base font-semibold text-white">
            Proxy & Latency
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Axios client routed via Vite proxy ({import.meta.env.VITE_API_BASE_URL || '/api/v1'}).
          </p>
        </div>
      </section>

      {error && (
        <section className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
            <div>
              <h3 className="text-sm font-semibold text-rose-300">
                API Communication Error ({error.code})
              </h3>
              <p className="mt-1 text-sm text-rose-200/80">{error.message}</p>
            </div>
          </div>
        </section>
      )}

      {errorProbe && (
        <section className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-5">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div className="space-y-1 text-sm">
              <h3 className="font-semibold text-amber-300">
                Centralized Error Handler Verified
              </h3>
              <p className="text-amber-100/80">
                Status <code className="rounded bg-slate-900 px-1.5 py-0.5">{errorProbe.statusCode}</code>{' '}
                • Code <code className="rounded bg-slate-900 px-1.5 py-0.5">{errorProbe.code}</code>{' '}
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
