// Export all Redis utilities
export { redisBase } from "./redisBase.js"
export {
  RedisGenericClient,
  createRedisGenericClient,
} from "./redisGenericClient.js"

// Re-export types from redis package for convenience
export type { RedisClientType } from "redis"
export type { RedisConfig } from "./redisBase.js"
export type { ExtractCacheKeyType } from "./redisGenericClient.js"
