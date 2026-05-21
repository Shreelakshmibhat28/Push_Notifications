import Redis from "ioredis";
import dotenv from "dotenv";

dotenv.config();

const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: process.env.REDIS_PORT,
  password: process.env.REDIS_PASSWORD || undefined,
  db: Number.isInteger(Number(process.env.REDIS_DB))
    ? Number(process.env.REDIS_DB)
    : 0,

  retryStrategy(times) {
    const delay = Math.min(times * 50, 2000);
    console.log(`Redis retry attempt ${times}, delay ${delay}`);
    return delay;
  },

  reconnectOnError(err) {
    console.error("Redis reconnect error:", err.message);
    return true;
  },

  maxRetriesPerRequest: 3
});

redis.on("connect", () => console.log("Redis connected"));
redis.on("error", (err) => console.error("Redis error:", err));
redis.on("close", () => console.warn("Redis connection closed"));
redis.on("reconnecting", () => console.log("Redis reconnecting..."));

export default redis;