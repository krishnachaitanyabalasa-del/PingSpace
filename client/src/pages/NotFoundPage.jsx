import { Link } from 'react-router-dom';

const NotFoundPage = () => (
  <div className="flex flex-col items-center justify-center rounded-3xl border border-sky-200/80 bg-white px-6 py-16 text-center shadow-lg shadow-sky-900/5">
    <p className="font-mono text-sm font-semibold text-sky-600">404</p>
    <h1 className="mt-2 font-display text-2xl font-bold text-slate-900">Page not found</h1>
    <p className="mt-2 text-sm text-slate-500">
      The route you requested does not exist in PingSpace.
    </p>
    <Link
      to="/"
      className="mt-6 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700"
    >
      Back to PingSpace
    </Link>
  </div>
);

export default NotFoundPage;
