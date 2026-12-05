import { Link } from 'react-router-dom';

const NotFoundPage = () => (
  <div className="mx-auto w-full max-w-md rounded-3xl border border-sky-200/80 bg-white/95 px-6 py-14 text-center shadow-lg shadow-sky-900/5 dark:border-slate-800 dark:bg-slate-900/95">
    <p className="font-mono text-sm font-semibold text-sky-600 dark:text-sky-400">404</p>
    <h1 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
      Page not found
    </h1>
    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
      The route you requested does not exist in PingSpace.
    </p>
    <Link
      to="/"
      className="mt-6 inline-flex h-10 items-center rounded-xl bg-sky-600 px-5 text-sm font-semibold text-white transition hover:bg-sky-700"
    >
      Back to PingSpace
    </Link>
  </div>
);

export default NotFoundPage;
