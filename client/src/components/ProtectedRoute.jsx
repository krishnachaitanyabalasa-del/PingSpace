import { Navigate, useLocation } from 'react-router-dom';
import BrandLogo from '@/components/BrandLogo';
import { useAuth } from '@/hooks/useAuth';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, initializing } = useAuth();
  const location = useLocation();

  if (initializing) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[#EFF6FF] dark:bg-[#090D16]">
        <BrandLogo size="lg" className="animate-pulse" />
        <p className="text-xs font-semibold tracking-wide text-sky-700 dark:text-sky-400">
          Connecting to PingSpace...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
};

export default ProtectedRoute;
