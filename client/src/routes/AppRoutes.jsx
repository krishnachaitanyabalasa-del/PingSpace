import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Radio } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import MainLayout from '@/layouts/MainLayout';

const HomePage = lazy(() => import('@/pages/HomePage'));
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const MessagingDashboard = lazy(() => import('@/pages/MessagingDashboard'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const RegisterPage = lazy(() => import('@/pages/RegisterPage'));

const RouteLoader = () => (
  <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[#EFF6FF]">
    <span className="flex h-11 w-11 animate-pulse items-center justify-center rounded-2xl bg-sky-600 text-white shadow-md shadow-sky-900/15">
      <Radio className="h-5 w-5" />
    </span>
    <p className="text-xs font-semibold tracking-wide text-sky-700">Loading PingSpace...</p>
  </div>
);

const AppRoutes = () => (
  <Suspense fallback={<RouteLoader />}>
    <Routes>
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MessagingDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/friends"
        element={
          <ProtectedRoute>
            <MessagingDashboard initialTab="friends" />
          </ProtectedRoute>
        }
      />
      <Route path="/demo" element={<MessagingDashboard demoMode />} />

      <Route element={<MainLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/status" element={<HomePage />} />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  </Suspense>
);

export default AppRoutes;
