# Type-Safe Redis - Quick Start Guide

## ⭐ Recommended: Simple Approach

Use the generic `RedisGenericClient` with TypeScript generics for type safety.

### 3-Step Setup

**Step 1: Define Your Cache Keys**

```typescript
// config/cacheKeys.ts
export const CACHE_KEYS = {
  users: {
    profile: (userId: number) => `user:${userId}:profile` as const,
    wallet: (userId: number) => `user:${userId}:wallet` as const,
  },
  games: {
    list: "games:list",
    details: (gameId: number) => `game:${gameId}:details` as const,
  },
} as const;

// Extract the type (one line!)
import { ExtractCacheKeyType } from "@digicroz/node-backend-utils";
export type CacheKey = ExtractCacheKeyType<typeof CACHE_KEYS>;
```

**Step 2: Create Typed Client**

```typescript
import { redisBase, createRedisGenericClient } from "@digicroz/node-backend-utils";
import { CACHE_KEYS, type CacheKey } from "./config/cacheKeys";

// Initialize Redis
await redisBase.initialize({ url: "redis://localhost:6379" });

// Create typed client
const cache = createRedisGenericClient<CacheKey>({ 
  prefix: "myapp" 
});
```

**Step 3: Use with Full Type Safety**

```typescript
// ✅ Type-safe operations
await cache.set(CACHE_KEYS.games.list, "data");
await cache.setObjEx(CACHE_KEYS.users.profile(123), 3600, userData);
const profile = await cache.getObj(CACHE_KEYS.users.profile(123));

// ❌ TypeScript prevents invalid keys
await cache.get("random:key"); // Compile error!
```

## Benefits

- ✅ **Minimal Code** - Just add a generic type parameter
- ✅ **Type Safety** - Catch errors at compile time
- ✅ **IDE Support** - Full autocomplete
- ✅ **No Extra Classes** - Uses the existing RedisGenericClient
- ✅ **Backward Compatible** - Works without types too
- ✅ **Zero Runtime Cost** - Types are compile-time only

## Examples

- **[simple-typed-redis-example.ts](./simple-typed-redis-example.ts)** - Recommended approach using generics
- **[typed-redis-example.ts](./typed-redis-example.ts)** - Alternative with dedicated TypedRedisClient class

## Without Type Safety

If you don't need type safety, just omit the generic type:

```typescript
const cache = createRedisGenericClient({ prefix: "myapp" });
await cache.set("any:key", "value"); // Accepts any string
```

## Complete Example

See [simple-typed-redis-example.ts](./simple-typed-redis-example.ts) for a full working example with services and best practices.
