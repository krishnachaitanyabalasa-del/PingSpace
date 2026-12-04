import { Navigate, useLocation } from 'react-router-dom';
import { Radio } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, initializing } = useAuth();
  const location = useLocation();

  if (initializing) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[#EFF6FF]">
        <span className="flex h-12 w-12 animate-pulse items-center justify-center rounded-2xl bg-sky-600 text-white shadow-md shadow-sky-900/15">
          <Radio className="h-6 w-6" />
        </span>
        <p className="text-xs font-semibold tracking-wide text-sky-700">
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
