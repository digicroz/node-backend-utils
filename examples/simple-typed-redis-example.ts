/**
 * Example: Type-Safe Redis with Generic Client
 *
 * This example demonstrates the simplified approach using generic types
 * with RedisGenericClient - no need for a separate TypedRedisClient class!
 */

import {
  redisBase,
  createRedisGenericClient,
  type ExtractCacheKeyType,
} from "@digicroz/node-backend-utils"

// ============================================================================
// Step 1: Define Your Cache Keys (One-time setup)
// ============================================================================

/**
 * Type-safe cache key definitions
 * Update keys here and types will auto-generate everywhere
 *
 * ⚠️ IMPORTANT: Always use `as const` for type inference!
 * 💡 TIP: Add `_pattern` field for bulk deletion support
 */
export const CACHE_KEYS = {
  games: {
    _pattern: "games:*" as const, // Pattern for deleting all game keys
    contestList: "games:contestList" as const,
    challengeList: "games:challengeList" as const,
    details: (gameId: number) => `games:${gameId}:details` as const,
  },
  contests: {
    _pattern: "contests:*" as const,
    details: (contestId: number) => `contests:${contestId}:details` as const,
    participants: (contestId: number) =>
      `contests:${contestId}:participants` as const,
    leaderboard: (contestId: number) =>
      `contests:${contestId}:leaderboard` as const,
  },
  users: {
    _pattern: "users:*" as const,
    profile: (userId: number) => `users:${userId}:profile` as const,
    wallet: (userId: number) => `users:${userId}:wallet` as const,
    matches: (userId: number) => `users:${userId}:matches` as const,
    // Sub-patterns for more granular deletion
    _profilePattern: (userId: number) => `users:${userId}:*` as const,
  },
  session: {
    _pattern: "session:*" as const,
    data: (sessionId: string) => `session:${sessionId}:data` as const,
    user: (sessionId: string) => `session:${sessionId}:user` as const,
  },
} as const

// ============================================================================
// Step 2: Extract Cache Key Type (One line!)
// ============================================================================

/**
 * Union type of all possible cache keys
 * ExtractCacheKeyType automatically extracts all string literals and
 * function return types from your CACHE_KEYS object
 */
export type CacheKey = ExtractCacheKeyType<typeof CACHE_KEYS>

// ============================================================================
// Step 3: Create Typed Redis Client
// ============================================================================

async function setupRedis() {
  // Initialize Redis connection (do this once at app startup)
  await redisBase.initialize({
    url: process.env.REDIS_URL || "redis://localhost:6379",
  })

  // Create typed Redis client by passing the generic type parameter
  const cache = createRedisGenericClient<CacheKey>({
    prefix: "myapp",
    isEnabled: true,
  })

  return cache
}

// ============================================================================
// Step 4: Use Type-Safe Cache Operations
// ============================================================================

async function exampleUsage() {
  const cache = await setupRedis()

  // ✅ Type-safe: Set string value
  await cache.set(CACHE_KEYS.games.contestList, "game1,game2,game3")

  // ✅ Type-safe: Get string value
  const contestList = await cache.get(CACHE_KEYS.games.contestList)
  console.log("Contest list:", contestList)

  // ✅ Type-safe: Set object with TTL (1 hour)
  interface GameDetails {
    id: number
    name: string
    description: string
  }

  const gameDetails: GameDetails = {
    id: 123,
    name: "Chess Master",
    description: "Strategic board game",
  }

  await cache.setObjEx(CACHE_KEYS.games.details(123), 3600, gameDetails)

  // ✅ Type-safe: Get typed object
  const cachedGame = await cache.getObj<GameDetails>(
    CACHE_KEYS.games.details(123)
  )
  if (cachedGame) {
    console.log("Game name:", cachedGame.name) // Fully typed!
  }

  // ✅ Type-safe: Dynamic keys with parameters
  const userId = 456
  const userProfile = {
    id: userId,
    name: "John Doe",
    email: "john@example.com",
  }

  await cache.setObjEx(CACHE_KEYS.users.profile(userId), 1800, userProfile)

  // ✅ Type-safe: All Redis operations
  await cache.del(CACHE_KEYS.users.profile(userId))
  await cache.delMultiple([
    CACHE_KEYS.users.profile(userId),
    CACHE_KEYS.users.wallet(userId),
  ])
  await cache.exists(CACHE_KEYS.games.details(123))
  await cache.expire(CACHE_KEYS.games.details(123), 7200)
  await cache.ttl(CACHE_KEYS.games.details(123))

  // ✅ Type-safe: Delete all keys matching a pattern (Production-safe with SCAN)
  // Delete all game-related keys
  const deletedGames = await cache.delByPattern(CACHE_KEYS.games._pattern)
  console.log(`Deleted ${deletedGames} game keys`)

  // Delete all user-related keys for a specific user
  const deletedUserData = await cache.delByPattern(
    CACHE_KEYS.users._profilePattern(userId)
  )
  console.log(`Deleted ${deletedUserData} keys for user ${userId}`)

  // Delete all session keys
  await cache.delByPattern(CACHE_KEYS.session._pattern)

  // ❌ TypeScript will prevent invalid keys at compile time
  // await cache.get("random:invalid:key"); // ❌ Type error!
  // await cache.set("typo:key", "value");    // ❌ Type error!
}

// ============================================================================
// Alternative: Without Type Safety (Default Behavior)
// ============================================================================

async function withoutTypeSafety() {
  await redisBase.initialize({
    url: process.env.REDIS_URL || "redis://localhost:6379",
  })

  // Don't pass generic type = accepts any string (backward compatible)
  const cache = createRedisGenericClient({
    prefix: "myapp",
  })

  // ✅ Works - accepts any string
  await cache.set("any:key:you:want", "value")
  await cache.get("random:key")
}

// ============================================================================
// Real-World Service Example
// ============================================================================

interface UserProfile {
  id: number
  name: string
  email: string
}

class UserService {
  constructor(
    private cache: ReturnType<typeof createRedisGenericClient<CacheKey>>
  ) {}

  async getUserProfile(userId: number): Promise<UserProfile | null> {
    // Try cache first
    const cached = await this.cache.getObj<UserProfile>(
      CACHE_KEYS.users.profile(userId)
    )

    if (cached) {
      console.log("Cache hit for user:", userId)
      return cached
    }

    // Cache miss - fetch from database
    console.log("Cache miss - fetching from DB")
    const user = await this.fetchUserFromDB(userId)

    if (user) {
      // Cache for 1 hour
      await this.cache.setObjEx(CACHE_KEYS.users.profile(userId), 3600, user)
    }

    return user
  }

  async updateUserProfile(
    userId: number,
    updates: Partial<UserProfile>
  ): Promise<void> {
    // Update in database
    await this.updateUserInDB(userId, updates)

    // Invalidate cache
    await this.cache.del(CACHE_KEYS.users.profile(userId))
  }

  private async fetchUserFromDB(userId: number): Promise<UserProfile | null> {
    // Simulate DB fetch
    return {
      id: userId,
      name: "John Doe",
      email: "john@example.com",
    }
  }

  private async updateUserInDB(
    userId: number,
    updates: Partial<UserProfile>
  ): Promise<void> {
    // Simulate DB update
    console.log("Updating user in DB:", userId, updates)
  }
}

// ============================================================================
// Usage Summary
// ============================================================================

/**
 * MINIMAL SETUP FOR END DEVELOPERS:
 *
 * 1. Define cache keys with `as const`
 * 2. Use ExtractCacheKeyType helper
 * 3. Pass type to createRedisGenericClient<YourType>
 * 4. Done! Full type safety everywhere
 *
 * Benefits:
 * ✅ Compile-time type checking
 * ✅ IDE autocomplete for all keys
 * ✅ Centralized key management
 * ✅ No extra classes needed
 * ✅ Backward compatible (works without types too)
 * ✅ Zero runtime overhead
 */

export { setupRedis, exampleUsage, withoutTypeSafety, UserService }
