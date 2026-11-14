import ioredis from 'ioredis';
import { config } from './config.js';

const redis = config.REDIS_ENABLED
  ? new ioredis({
      host: config.REDIS_HOST,
      port: config.REDIS_PORT,
      username: config.REDIS_USERNAME,
      password: config.REDIS_PASSWORD,
      ...(config.REDIS_TLS ? { tls: {} } : {}),
    })
  : null;

if (redis) {
  redis.on('connect', () => {
    console.log('Connected to Redis');
  });

  redis.on('error', (err) => {
    console.error('Redis connection error:', err);
  });
} else {
  console.warn('Redis is disabled. Token blacklist checks are unavailable.');
}

export default redis;
