import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const configDirectory = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({
  path: path.resolve(configDirectory, '../../.env'),
});

if (!process.env.MONGO_URI) {
  throw new Error("MONGO_URI is not defined in environment variables");
}

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is not defined in environment variables");
}

if (!process.env.GOOGLE_CLIENT_ID) {
  throw new Error("GOOGLE_CLIENT_ID is not defined in environment variables");
}

if (!process.env.GOOGLE_CLIENT_SECRET) {
  throw new Error("GOOGLE_CLIENT_SECRET is not defined in environment variables");
}

if (!process.env.GOOGLE_CALLBACK_URL) {
  throw new Error("GOOGLE_CALLBACK_URL is not defined in environment variables");
}

if (!process.env.FRONTEND_URL) {
  throw new Error("FRONTEND_URL is not defined in environment variables");
}

if (!process.env.IMG_KIT_PRIVATE_KEY) {
  throw new Error("IMG_KIT_PRIVATE_KEY is not defined in environment variables");
}

if (!process.env.IMG_KIT_PUBLIC_KEY) {
  throw new Error("IMG_KIT_PUBLIC_KEY is not defined in environment variables");
}

if (!process.env.IMG_KIT_URL_ENDPOINT) {
  throw new Error("IMG_KIT_URL_ENDPOINT is not defined in environment variables");
}

const redisEnabled = process.env.REDIS_ENABLED === "true";
const redisTlsEnabled = process.env.REDIS_TLS === "true";

if (redisEnabled && !process.env.REDIS_HOST) {
  throw new Error("REDIS_HOST is required when REDIS_ENABLED=true");
}

if (redisEnabled && !process.env.REDIS_PORT) {
  throw new Error("REDIS_PORT is required when REDIS_ENABLED=true");
}

if (redisEnabled && !process.env.REDIS_PASSWORD) {
  throw new Error("REDIS_PASSWORD is required when REDIS_ENABLED=true");
}

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("STRIPE_SECRET_KEY is not defined in environment variables");
}

if (!process.env.STRIPE_WEBHOOK_SECRET) {
  throw new Error("STRIPE_WEBHOOK_SECRET is not defined in environment variables");
}

if (!process.env.GROQ_API_KEY) {
  throw new Error("GROQ_API_KEY is not defined in environment variables");
}

export const config = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGO_URI: process.env.MONGO_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
  GOOGLE_CALLBACK_URL: process.env.GOOGLE_CALLBACK_URL,
  FRONTEND_URL: process.env.FRONTEND_URL,
  IMG_KIT_PRIVATE_KEY: process.env.IMG_KIT_PRIVATE_KEY,
  IMG_KIT_PUBLIC_KEY: process.env.IMG_KIT_PUBLIC_KEY,
  IMG_KIT_URL_ENDPOINT: process.env.IMG_KIT_URL_ENDPOINT,
  REDIS_ENABLED: redisEnabled,
  REDIS_USERNAME: process.env.REDIS_USERNAME || "default",
  REDIS_TLS: redisTlsEnabled,
  REDIS_HOST: process.env.REDIS_HOST,
  REDIS_PORT: process.env.REDIS_PORT,
  REDIS_PASSWORD: process.env.REDIS_PASSWORD,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
  GROQ_API_KEY: process.env.GROQ_API_KEY,
  STORE_NAME: process.env.STORE_NAME || 'Snitch',
  INTEGRATION_ADMIN_EMAIL: process.env.INTEGRATION_ADMIN_EMAIL,
  INTEGRATION_API_VERSION: process.env.INTEGRATION_API_VERSION || 'v1',
};
