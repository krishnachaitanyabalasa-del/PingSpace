import { Link } from 'react-router-dom';
import { Radio } from 'lucide-react';

const Navbar = () => {
  const appName = import.meta.env.VITE_APP_NAME || 'PingSpace';

  return (
    <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30">
            <Radio className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight text-white">
            {appName}
          </span>
        </Link>

        <span className="rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-400">
          MERN Foundation
        </span>
      </div>
    </header>
  );
};

export default Navbar;
