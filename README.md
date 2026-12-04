# PingSpace

Full-stack MERN project foundation built with React (Vite), Tailwind CSS, Node.js, Express.js, and MongoDB (Mongoose).

## Project Structure

```text
PingSpace/
├── client/                  # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── api/             # Axios instance and endpoint modules
│   │   ├── components/      # Reusable UI components & ErrorBoundary
│   │   ├── hooks/           # Custom React hooks
│   │   ├── layouts/         # Application shell layouts
│   │   ├── pages/           # Route-level page components
│   │   ├── routes/          # React Router route configuration
│   │   └── utils/           # Client-side helpers & error normalization
│   ├── .env                 # Local Vite environment variables
│   ├── .env.example
│   └── vite.config.js       # Vite + Tailwind v4 + /api proxy config
├── server/                  # Node.js + Express.js + Mongoose backend
│   ├── src/
│   │   ├── config/          # Environment loader & Mongoose DB connection
│   │   ├── constants/       # HTTP status codes
│   │   ├── controllers/     # Request handlers
│   │   ├── middleware/      # 404 & centralized error-handling middleware
│   │   ├── models/          # Mongoose schemas & models
│   │   ├── routes/          # Versioned API route modules
│   │   ├── services/        # Business logic layer
│   │   ├── utils/           # ApiError, ApiResponse, asyncHandler
│   │   ├── validators/      # Request validation schemas
│   │   ├── app.js           # Express app configuration
│   │   └── server.js        # HTTP server & graceful shutdown entrypoint
│   ├── .env                 # Local backend environment variables
│   └── .env.example
└── package.json             # Root scripts for concurrent development
```

## Environment Variables

### Backend (`server/.env`)
- `NODE_ENV` — `development` or `production`
- `PORT` — API server port (default: `5000`)
- `API_PREFIX` — Versioned route prefix (default: `/api/v1`)
- `MONGODB_URI` — MongoDB connection string (default: `mongodb://127.0.0.1:27017/pingspace`)
- `CORS_ORIGIN` — Comma-separated allowed frontend origins (default: `http://localhost:5173`)

### Frontend (`client/.env`)
- `VITE_API_BASE_URL` — Base path for API calls (default: `/api/v1`)
- `VITE_APP_NAME` — Display name (default: `PingSpace`)

## Scripts

Run from the root directory (`d:\PingSpace`):

- `npm run dev` — Start both Express backend and Vite frontend concurrently
- `npm run dev:server` — Start only the backend in watch mode
- `npm run dev:client` — Start only the Vite frontend
- `npm run build` — Build the frontend production bundle
- `npm run lint` — Run ESLint on the frontend
