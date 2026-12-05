import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import env from './config/env.js';
import apiRoutes from './routes/index.js';
import compressResponses from './middleware/compression.middleware.js';
import notFoundHandler from './middleware/notFound.middleware.js';
import errorHandler from './middleware/error.middleware.js';

const app = express();

// Trust first proxy when deployed behind TLS-terminating load balancers
app.set('trust proxy', 1);

// Security and cross-origin middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: env.corsOrigins,
    credentials: true,
  })
);

// Request logging, cookies, and body parsers
if (!env.isProd) {
  app.use(morgan('dev'));
}
app.use(cookieParser());
app.use(compressResponses);
app.use(express.json({ limit: '3mb' }));
app.use(express.urlencoded({ extended: true, limit: '3mb' }));

// Root probe
app.get('/', (_req, res) => {
  res.json({
    name: 'PingSpace API',
    status: 'running',
    apiPrefix: env.apiPrefix,
  });
});

// Versioned API routes
app.use(env.apiPrefix, apiRoutes);

// 404 and centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
