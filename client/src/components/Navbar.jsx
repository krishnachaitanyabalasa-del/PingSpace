import { Link, useNavigate } from 'react-router-dom';
import { Activity, LogOut, MessageCircle, Radio, Sparkles, User } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';

const Navbar = () => {
  const appName = import.meta.env.VITE_APP_NAME || 'PingSpace';
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out of PingSpace');
    navigate('/login');
  };

  return (
    <header className="border-b border-sky-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link to={isAuthenticated ? '/' : '/login'} className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-600 text-white shadow-xs">
            <Radio className="h-5 w-5" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900">
            {appName}
          </span>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-2.5">
          <Link
            to="/status"
            className="hidden items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-1.5 text-xs font-medium text-sky-800 transition hover:bg-sky-100 sm:inline-flex"
          >
            <Activity className="h-3.5 w-3.5 text-sky-600" />
            <span>System Status</span>
          </Link>

          {isAuthenticated ? (
            <>
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-700"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>Messages</span>
              </Link>
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-xl border border-sky-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-sky-50"
              >
                {user?.profilePicture ? (
                  <img
                    src={user.profilePicture}
                    alt={user.name}
                    loading="lazy"
                    decoding="async"
                    className="h-5 w-5 rounded-full object-cover"
                  />
                ) : (
                  <User className="h-4 w-4 text-sky-600" />
                )}
                <span className="hidden sm:inline">{user?.name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/demo"
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-100"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Live Demo</span>
              </Link>
              <Link
                to="/login"
                className="rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:text-sky-700"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-700"
              >
                Get Started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
