import mongoose from 'mongoose';
import env from './env.js';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersRegistered = false;

const registerConnectionListeners = () => {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    console.log(`[MongoDB] Connected to ${mongoose.connection.name}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Connection disconnected');
  });

  mongoose.connection.on('error', (error) => {
    console.error(`[MongoDB] Connection error: ${error.message}`);
  });
};

/**
 * Establishes the Mongoose connection using configured environment variables.
 * Returns true when connected and false when the initial attempt fails.
 */
export const connectDB = async () => {
  registerConnectionListeners();

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 5000,
    });
    return true;
  } catch (error) {
    console.error(`[MongoDB] Initial connection failed: ${error.message}`);
    console.warn(
      '[MongoDB] Server will continue running; update MONGODB_URI or start MongoDB to enable persistence.'
    );
    return false;
  }
};

/**
 * Gracefully closes the active Mongoose connection.
 */
export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
};

/**
 * Returns the current Mongoose connection status for health diagnostics.
 */
export const getDatabaseStatus = () => {
  const stateCode = mongoose.connection.readyState;
  return {
    state: READY_STATES[stateCode] || 'unknown',
    readyState: stateCode,
    host: mongoose.connection.host || null,
    name: mongoose.connection.name || null,
  };
};
