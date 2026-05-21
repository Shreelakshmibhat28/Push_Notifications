import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    testTimeout: 15000,
    hookTimeout: 15000,
    pool: "forks",
    poolOptions: {
      forks: {
        singleFork: true,
      },
    },
    env: {
      NODE_ENV: "test",
      JWT_SECRET: "test-jwt-secret-key-for-vitest",
      JWT_EXPIRES_IN: "1h",
      MONGODB_URL: "mongodb://localhost:27017/notifications_test",
      REDIS_HOST: "127.0.0.1",
      REDIS_PORT: "6379",
    },
  },
});
