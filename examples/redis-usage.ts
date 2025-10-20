/**
 * Example usage of @digicroz/node-backend-utils Redis utilities
 *
 * Make sure to set REDIS_URL environment variable:
 * REDIS_URL=redis://localhost:6379
 */

import {
  redisBase,
  createRedisClient,
  type RedisClientType,
} from "@digicroz/node-backend-utils"

// Example 1: Initialize Redis at application startup
async function initializeApp() {
  console.log("Initializing Redis...")
  await redisBase.initialize()

  const status = redisBase.getStatus()
  console.log("Redis Status:", status)
}

// Example 2: Simple key-value operations
async function simpleKeyValueExample() {
  const cache = createRedisClient("app", true)

  // Set and get string values
  await cache.set("greeting", "Hello, World!")
  const greeting = await cache.get("greeting")
  console.log("Greeting:", greeting)

  // Set with expiration (60 seconds)
  await cache.setEx("temp", 60, "This will expire in 60 seconds")

  // Check TTL
  const ttl = await cache.ttl("temp")
  console.log("TTL for temp key:", ttl, "seconds")
}

// Example 3: Object storage with type safety
interface User {
  id: string
  name: string
  email: string
  role: "admin" | "user"
}

async function objectStorageExample() {
  const userCache = createRedisClient("user", true)

  const user: User = {
    id: "123",
    name: "John Doe",
    email: "john@example.com",
    role: "admin",
  }

  // Store object with 1 hour expiration
  await userCache.setObjEx("profile:123", 3600, user)

  // Retrieve object with type safety
  const retrievedUser = await userCache.getObj<User>("profile:123")
  console.log("Retrieved User:", retrievedUser)
}

// Example 4: Session management
interface Session {
  userId: string
  email: string
  loginTime: number
  ipAddress: string
}

async function sessionManagementExample() {
  const sessionCache = createRedisClient("session", true)

  const sessionId = "sess_abc123"
  const session: Session = {
    userId: "user_123",
    email: "user@example.com",
    loginTime: Date.now(),
    ipAddress: "192.168.1.1",
  }

  // Store session with 24 hour expiration
  await sessionCache.setObjEx(sessionId, 86400, session)

  // Retrieve session
  const retrievedSession = await sessionCache.getObj<Session>(sessionId)
  console.log("Session:", retrievedSession)

  // Check if session exists
  const exists = await sessionCache.exists(sessionId)
  console.log("Session exists:", exists === 1)

  // Extend session expiration
  await sessionCache.expire(sessionId, 86400)
}

// Example 5: Rate limiting
async function rateLimitingExample(userId: string) {
  const rateLimitCache = createRedisClient("ratelimit", true)
  const maxRequests = 100
  const windowSeconds = 60

  const key = `${userId}:requests`

  // Increment request count
  const count = await rateLimitCache.incr(key)

  if (count === 1) {
    // First request in window, set expiration
    await rateLimitCache.expire(key, windowSeconds)
  }

  const allowed = count !== null && count <= maxRequests
  console.log(
    `Rate limit for ${userId}: ${count}/${maxRequests} - ${
      allowed ? "ALLOWED" : "BLOCKED"
    }`
  )

  return allowed
}

// Example 6: Counter operations
async function counterExample() {
  const cache = createRedisClient("stats", true)

  // Increment page views
  await cache.incr("pageviews")
  await cache.incrBy("pageviews", 5)

  // Decrement inventory
  await cache.set("inventory:item123", "100")
  await cache.decr("inventory:item123")

  const pageviews = await cache.get("pageviews")
  const inventory = await cache.get("inventory:item123")

  console.log("Page views:", pageviews)
  console.log("Inventory:", inventory)
}

// Example 7: Pattern matching and bulk operations
async function patternMatchingExample() {
  const cache = createRedisClient("product", true)

  // Add some products
  await cache.set("electronics:laptop", "Laptop details")
  await cache.set("electronics:phone", "Phone details")
  await cache.set("books:novel", "Novel details")

  // Find all electronics
  const electronicKeys = await cache.keys("electronics:*")
  console.log("Electronic products:", electronicKeys)

  // Delete multiple keys
  if (electronicKeys && electronicKeys.length > 0) {
    await cache.delMultiple(electronicKeys)
    console.log("Deleted electronic products")
  }
}

// Example 8: Hash operations
async function hashExample() {
  const cache = createRedisClient("config", true)

  // Store configuration as hash
  await cache.hSet("app", "version", "1.0.0")
  await cache.hSet("app", "environment", "production")
  await cache.hSet("app", "debug", "false")

  // Get single field
  const version = await cache.hGet("app", "version")
  console.log("App version:", version)

  // Get all fields
  const config = await cache.hGetAll("app")
  console.log("Full config:", config)
}

// Example 9: List operations (queue)
async function queueExample() {
  const cache = createRedisClient("queue", true)

  // Add jobs to queue
  await cache.rPush("jobs", "job1", "job2", "job3")

  // Process jobs from queue
  const job = await cache.lPop("jobs")
  console.log("Processing job:", job)

  // Get remaining jobs
  const remainingJobs = await cache.lRange("jobs", 0, -1)
  console.log("Remaining jobs:", remainingJobs)
}

// Example 10: Set operations (unique members)
async function setExample() {
  const cache = createRedisClient("tags", true)

  // Add tags (duplicates are automatically ignored)
  await cache.sAdd("post:123:tags", "javascript", "typescript", "nodejs")
  await cache.sAdd("post:123:tags", "typescript") // Won't add duplicate

  // Get all tags
  const tags = await cache.sMembers("post:123:tags")
  console.log("Post tags:", tags)

  // Remove a tag
  await cache.sRem("post:123:tags", "javascript")
}

// Example 11: Custom operations with direct client access
async function customOperationsExample() {
  const cache = createRedisClient("custom", true)

  // Use safeExecute for custom Redis operations
  const result = await cache.safeExecute(
    async (client: RedisClientType, addPrefix) => {
      const key = addPrefix("mykey")

      // Use any Redis command
      await client.set(key, "value")
      const value = await client.get(key)

      return value
    }
  )

  console.log("Custom operation result:", result)
}

// Example 12: Graceful error handling
async function errorHandlingExample() {
  // Create a disabled client
  const disabledCache = createRedisClient("disabled", false)

  // All operations return null when disabled
  const result = await disabledCache.get("anykey")
  console.log("Result from disabled cache:", result) // null

  // Check if client is enabled and connected
  console.log("Is enabled:", disabledCache.isClientEnabled())
  console.log("Is connected:", disabledCache.isClientConnected())
}

// Main function to run all examples
async function main() {
  try {
    await initializeApp()

    console.log("\n--- Example 2: Simple Key-Value ---")
    await simpleKeyValueExample()

    console.log("\n--- Example 3: Object Storage ---")
    await objectStorageExample()

    console.log("\n--- Example 4: Session Management ---")
    await sessionManagementExample()

    console.log("\n--- Example 5: Rate Limiting ---")
    await rateLimitingExample("user123")
    await rateLimitingExample("user123") // Second request

    console.log("\n--- Example 6: Counter Operations ---")
    await counterExample()

    console.log("\n--- Example 7: Pattern Matching ---")
    await patternMatchingExample()

    console.log("\n--- Example 8: Hash Operations ---")
    await hashExample()

    console.log("\n--- Example 9: Queue Operations ---")
    await queueExample()

    console.log("\n--- Example 10: Set Operations ---")
    await setExample()

    console.log("\n--- Example 11: Custom Operations ---")
    await customOperationsExample()

    console.log("\n--- Example 12: Error Handling ---")
    await errorHandlingExample()

    // Cleanup
    await redisBase.disconnect()
    console.log("\n✅ All examples completed successfully!")
  } catch (error) {
    console.error("Error running examples:", error)
  }
}

// Run examples
main()
