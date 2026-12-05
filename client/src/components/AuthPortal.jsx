import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  AtSign,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Moon,
  Radio,
  ShieldCheck,
  Sun,
  User,
  Zap,
} from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';

const HERO_HIGHLIGHTS = [
  'Real-time Socket.IO messaging & typing indicators',
  'Chrome-style multi-tab conversation workspace',
  'Photos, videos & browser voice notes built-in',
  'Live friend discovery, requests & read receipts',
];

const SECURITY_BADGES = [
  { icon: ShieldCheck, label: 'JWT & HttpOnly Auth', accent: 'text-amber-500' },
  { icon: Radio, label: 'Socket.IO Live Sync', accent: 'text-sky-500' },
  { icon: Zap, label: 'Instant Tab Switching', accent: 'text-cyan-500' },
];

const INPUT_CLASS =
  'w-full rounded-xl border border-sky-200/90 bg-white py-2.5 pr-3.5 pl-10 text-base text-slate-900 placeholder-slate-400 shadow-2xs transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-none sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-sky-500 dark:focus:ring-sky-500/20';

const AuthPortal = ({ initialMode = 'signin' }) => {
  const { isAuthenticated, initializing, login, register } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const [mode, setMode] = useState(initialMode);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError(null);
  }, [initialMode]);

  const redirectTo = location.state?.from?.pathname || '/';
  const signedOutNotice = Boolean(location.state?.signedOut) && mode === 'signin';

  if (initializing) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[#EFF6FF] dark:bg-[#090D16]">
        <BrandLogo size="lg" className="animate-pulse" />
        <p className="text-xs font-semibold tracking-wide text-sky-700 dark:text-sky-400">
          Checking session...
        </p>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const switchMode = (nextMode) => {
    if (nextMode === mode) return;
    setError(null);
    setShowPassword(false);
    setMode(nextMode);
    navigate(nextMode === 'signup' ? '/register' : '/login', {
      replace: true,
      state: location.state?.from ? { from: location.state.from } : undefined,
    });
  };

  const handleLoginChange = (e) => {
    const { name, value } = e.target;
    setLoginForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleRegisterChange = (e) => {
    const { name, value } = e.target;
    setRegisterForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login(loginForm);
      toast.success('Welcome back to PingSpace');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err);
      toast.error('Sign in failed', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const payload = {
        name: registerForm.name,
        email: registerForm.email,
        password: registerForm.password,
        ...(registerForm.username.trim() ? { username: registerForm.username.trim() } : {}),
      };
      await register(payload);
      toast.success('Account created!', 'Welcome to PingSpace.');
      navigate('/', { replace: true });
    } catch (err) {
      setError(err);
      toast.error('Registration failed', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const isSignIn = mode === 'signin';

  return (
    <div className="grid min-h-dvh w-full grid-cols-1 lg:grid-cols-2">
      {/* Left Brand Showcase Panel */}
      <section
        aria-label="PingSpace overview"
        className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#08203E] via-[#0369A1] to-[#0284C7] px-6 py-8 text-white sm:px-10 sm:py-10 lg:px-14 lg:py-12"
      >
        {/* Subtle Architectural Grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.14) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />
        {/* Decorative Arc Rings */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full border border-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-24 h-96 w-96 rounded-full border border-white/10 bg-cyan-300/15 blur-3xl"
        />

        {/* Top Brand Lockup */}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-white/10 shadow-lg shadow-black/20 backdrop-blur-md">
              <BrandLogo size="sm" />
            </span>
            <span className="font-display text-base font-semibold tracking-tight text-white">
              PingSpace
            </span>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition hover:bg-white/20 lg:hidden"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        {/* Hero Copy + Feature Bullets */}
        <div className="relative z-10 my-8 max-w-lg lg:my-0">
          <h1 className="font-display text-3xl leading-[1.08] font-extrabold tracking-tight text-white sm:text-5xl">
            Conversations
            <span className="mt-1 block font-serif text-2xl font-normal italic text-sky-100/95 sm:text-4xl">
              built for real-time teams.
            </span>
          </h1>

          <p className="mt-4 text-sm leading-relaxed text-sky-100/90 sm:text-base">
            Message friends and collaborate in real time — see every reply, voice note, and multi-tab chat update the moment it happens. No refresh, no lag.
          </p>

          <ul className="mt-6 space-y-3 sm:mt-8">
            {HERO_HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-center gap-3 text-xs text-sky-50 sm:text-sm">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10">
                  <Check className="h-3 w-3 text-white" strokeWidth={2.75} />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 hidden text-xs text-sky-100/75 lg:block">
          PingSpace • Real-Time Multi-Tab Messaging Workspace
        </p>
      </section>

      {/* Right Authentication Panel */}
      <section
        aria-label={isSignIn ? 'Sign in form' : 'Create account form'}
        className="relative flex flex-col items-center justify-center bg-[#F3F9FF] px-4 py-8 text-slate-900 sm:px-8 sm:py-12 dark:bg-[#090D16] dark:text-slate-100"
      >
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          title={isDark ? 'Light theme' : 'Dark theme'}
          className="absolute top-5 right-5 hidden h-9 w-9 items-center justify-center rounded-xl border border-sky-200/80 bg-white text-slate-600 shadow-2xs transition hover:bg-sky-50 hover:text-sky-700 lg:flex dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <div className="w-full max-w-[400px]">
          <div key={mode} className="animate-ps-toast">
            <p className="text-[11px] font-bold tracking-[0.16em] text-sky-600 uppercase dark:text-sky-400">
              {isSignIn ? 'Welcome back' : 'Get started'}
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px] dark:text-white">
              {isSignIn ? 'Sign in to continue' : 'Create your account'}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {isSignIn
                ? 'Your conversations are one click away.'
                : 'Start chatting in real time with multi-tab messaging.'}
            </p>

            {/* Mode Switcher */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="mt-6 grid grid-cols-2 rounded-xl border border-sky-200/80 bg-sky-100/75 p-1 dark:border-slate-800 dark:bg-slate-900"
            >
              <button
                type="button"
                role="tab"
                aria-selected={isSignIn}
                onClick={() => switchMode('signin')}
                className={`h-9 rounded-lg text-xs font-semibold transition ${
                  isSignIn
                    ? 'bg-white text-sky-700 shadow-xs ring-1 ring-sky-200/70 dark:bg-slate-800 dark:text-white dark:ring-slate-700'
                    : 'text-slate-600 hover:text-sky-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={!isSignIn}
                onClick={() => switchMode('signup')}
                className={`h-9 rounded-lg text-xs font-semibold transition ${
                  !isSignIn
                    ? 'bg-white text-sky-700 shadow-xs ring-1 ring-sky-200/70 dark:bg-slate-800 dark:text-white dark:ring-slate-700'
                    : 'text-slate-600 hover:text-sky-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Sign Up
              </button>
            </div>

            {signedOutNotice && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>You have signed out cleanly. Sign back in anytime.</span>
              </div>
            )}

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200">
                <p className="font-semibold">{error.message}</p>
                {Array.isArray(error.details) && error.details.length > 0 && (
                  <ul className="mt-1 list-disc pl-5 text-xs text-rose-600 dark:text-rose-300">
                    {error.details.map((item, idx) => (
                      <li key={`${item.field}-${idx}`}>
                        {item.field}: {item.message}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {isSignIn ? (
              <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Email address
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                    <input
                      id="login-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      value={loginForm.email}
                      onChange={handleLoginChange}
                      placeholder="you@example.com"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Password
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={loginForm.password}
                      onChange={handleLoginChange}
                      placeholder="Enter your password"
                      className={`${INPUT_CLASS} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0EA5E9] via-[#0284C7] to-[#0369A1] px-4 text-sm font-semibold text-white shadow-md shadow-sky-600/25 transition hover:brightness-110 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:focus-visible:ring-offset-[#090D16]"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? 'Signing in...' : 'Sign In to PingSpace'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-3.5">
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="register-name"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Full Name
                    </label>
                    <div className="relative mt-1.5">
                      <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                      <input
                        id="register-name"
                        name="name"
                        type="text"
                        required
                        value={registerForm.name}
                        onChange={handleRegisterChange}
                        placeholder="Alex Morgan"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="register-username"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Username <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <div className="relative mt-1.5">
                      <AtSign className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                      <input
                        id="register-username"
                        name="username"
                        type="text"
                        value={registerForm.username}
                        onChange={handleRegisterChange}
                        placeholder="alex_morgan"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="register-email"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Email address
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                    <input
                      id="register-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      value={registerForm.email}
                      onChange={handleRegisterChange}
                      placeholder="you@example.com"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="register-password"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Password
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                    <input
                      id="register-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={registerForm.password}
                      onChange={handleRegisterChange}
                      placeholder="At least 6 characters"
                      className={`${INPUT_CLASS} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0EA5E9] via-[#0284C7] to-[#0369A1] px-4 text-sm font-semibold text-white shadow-md shadow-sky-600/25 transition hover:brightness-110 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:focus-visible:ring-offset-[#090D16]"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? 'Creating account...' : 'Create Account'}
                </button>
              </form>
            )}

            {/* Security / Feature Strip Divider */}
            <div className="mt-7 flex items-center gap-3">
              <span className="h-px flex-1 bg-sky-200/80 dark:bg-slate-800" />
              <span className="text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase dark:text-slate-500">
                Secure Sign-In
              </span>
              <span className="h-px flex-1 bg-sky-200/80 dark:bg-slate-800" />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              {SECURITY_BADGES.map((badge) => (
                <div
                  key={badge.label}
                  className="flex flex-col items-center gap-1 rounded-xl px-1.5 py-2"
                >
                  <badge.icon className={`h-4 w-4 ${badge.accent}`} />
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {badge.label}
                  </span>
                </div>
              ))}
            </div>

            <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
              {isSignIn ? (
                <>
                  New to PingSpace?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="font-semibold text-sky-600 transition hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="font-semibold text-sky-600 transition hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300"
                  >
                    Sign in
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AuthPortal;
