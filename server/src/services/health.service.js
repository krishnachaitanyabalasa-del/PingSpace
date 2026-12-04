import env from '../config/env.js';
import { getDatabaseStatus } from '../config/db.js';

/**
 * Collects runtime, API, and database health diagnostics.
 */
export const getHealthStatus = () => {
  const database = getDatabaseStatus();

  return {
    service: 'PingSpace API',
    status: 'ok',
    environment: env.nodeEnv,
    uptimeSeconds: Math.round(process.uptime()),
    database,
    timestamp: new Date().toISOString(),
  };
};
