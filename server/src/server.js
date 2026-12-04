import http from 'node:http';
import app from './app.js';
import env from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { closeSocketServer, initSocketServer } from './socket/index.js';

let httpServer;

const startServer = async () => {
  await connectDB();

  httpServer = http.createServer(app);
  initSocketServer(httpServer);

  httpServer.listen(env.port, () => {
    console.log(
      `[Server] PingSpace API listening on http://localhost:${env.port}${env.apiPrefix} (${env.nodeEnv})`
    );
  });
};

const shutdown = async (signal) => {
  console.log(`[Server] Received ${signal}. Shutting down gracefully...`);
  await closeSocketServer();

  if (httpServer) {
    httpServer.close(async () => {
      await disconnectDB();
      console.log('[Server] HTTP server and database connections closed.');
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  console.error('[Process] Unhandled Rejection:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('[Process] Uncaught Exception:', error);
  process.exit(1);
});

startServer();
