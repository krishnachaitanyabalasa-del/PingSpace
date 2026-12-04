import { useCallback, useEffect, useState } from 'react';
import { fetchHealthStatus } from '@/api/healthApi';

export const useHealthCheck = () => {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [latencyMs, setLatencyMs] = useState(null);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    const startedAt = performance.now();

    try {
      const response = await fetchHealthStatus();
      setHealth(response.data);
      setLatencyMs(Math.round(performance.now() - startedAt));
    } catch (err) {
      setHealth(null);
      setError(err);
      setLatencyMs(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  return {
    health,
    error,
    loading,
    latencyMs,
    refresh: checkHealth,
  };
};
