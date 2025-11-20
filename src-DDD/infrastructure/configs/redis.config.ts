import "dotenv/config";
import { createClient, type RedisClientType } from "redis";

const redisUrlFromEnv = process.env.REDIS_URL;
const redisHost = process.env.REDIS_HOST || "localhost";
const redisPort = Number(process.env.REDIS_PORT || 6379);
const redisPassword = process.env.REDIS_PASSWORD || undefined;
const redisDb = Number(process.env.REDIS_DB || 0);

const redisClient: RedisClientType = createClient({
  url: redisUrlFromEnv ?? `redis://${redisHost}:${redisPort}`,
  password: redisPassword,
  database: redisDb,
});

let hasLoggedReady = false;

redisClient.on("ready", () => {
  if (!hasLoggedReady) {
    console.log("Redis: connected");
    hasLoggedReady = true;
  }
});

redisClient.on("error", (error: unknown) => {
  console.error("Redis: connection error", error);
});

redisClient.on("reconnecting", () => {
  console.warn("Redis: reconnecting");
});

async function initializeRedis(): Promise<RedisClientType> {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
  return redisClient;
}

export { redisClient, initializeRedis };
