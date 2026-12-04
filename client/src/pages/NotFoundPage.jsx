import { Link } from 'react-router-dom';

const NotFoundPage = () => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/50 px-6 py-16 text-center">
    <p className="text-sm font-semibold text-indigo-400">404</p>
    <h1 className="mt-2 text-2xl font-bold text-white">Page not found</h1>
    <p className="mt-2 text-sm text-slate-400">
      The route you requested does not exist in PingSpace.
    </p>
    <Link
      to="/"
      className="mt-6 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
    >
      Back to Home
    </Link>
  </div>
);

export default NotFoundPage;
