import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, MessageCircle, Moon, Sun, User } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';

const Navbar = () => {
  const appName = import.meta.env.VITE_APP_NAME || 'PingSpace';
  const { user, isAuthenticated, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const isLoginPage = location.pathname === '/login';
  const isRegisterPage = location.pathname === '/register';

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out of PingSpace');
    navigate('/login', { state: { signedOut: true } });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-sky-200/70 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/85">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          to={isAuthenticated ? '/' : '/login'}
          className="flex min-w-0 items-center gap-2.5 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none rounded-xl"
        >
          <BrandLogo size="md" />
          <span className="font-display truncate text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            {appName}
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Light theme' : 'Dark theme'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-200/80 bg-white text-slate-600 transition hover:bg-sky-50 hover:text-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {isAuthenticated ? (
            <>
              <Link
                to="/"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-sky-600 px-3 text-xs font-semibold text-white transition hover:bg-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
              >
                <MessageCircle className="h-4 w-4" />
                <span className="hidden xs:inline sm:inline">Messages</span>
              </Link>
              <Link
                to="/profile"
                className="flex h-9 items-center gap-2 rounded-xl border border-sky-200/80 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-sky-50 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {user?.profilePicture ? (
                  <img
                    src={user.profilePicture}
                    alt={user.name}
                    className="h-5 w-5 rounded-full object-cover"
                  />
                ) : (
                  <User className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                )}
                <span className="hidden max-w-[120px] truncate sm:inline">{user?.name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sky-200/80 bg-white px-2.5 text-xs font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-rose-500/40 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </>
          ) : (
            <>
              {!isLoginPage && (
                <Link
                  to="/login"
                  className="inline-flex h-9 items-center rounded-xl px-3 text-xs font-semibold text-slate-600 transition hover:bg-sky-50 hover:text-sky-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  Sign In
                </Link>
              )}
              {!isRegisterPage && (
                <Link
                  to="/register"
                  className="inline-flex h-9 items-center rounded-xl bg-sky-600 px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
                >
                  Create Account
                </Link>
              )}
            </>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
