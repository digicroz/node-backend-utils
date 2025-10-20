import { RedisClientType } from "redis";
import { redisBase } from "./redisBase.js";

interface RedisGenericClientConfig {
    prefix: string;
    isEnabled: boolean;
}

class RedisGenericClient {
    private readonly keyPrefix: string;
    private readonly isEnabled: boolean;

    constructor(config: RedisGenericClientConfig) {
        this.keyPrefix = config.prefix.endsWith(":") ? config.prefix : `${config.prefix}:`;
        this.isEnabled = config.isEnabled;
    }

    private addPrefix(key: string): string {
        if (key.startsWith(this.keyPrefix)) {
            return key;
        }
        return `${this.keyPrefix}${key}`;
    }

    private removePrefix(key: string): string {
        if (key.startsWith(this.keyPrefix)) {
            return key.slice(this.keyPrefix.length);
        }
        return key;
    }

    public isClientEnabled(): boolean {
        return this.isEnabled;
    }

    public isClientConnected(): boolean {
        if (!this.isEnabled) {
            return false;
        }
        return redisBase.isClientConnected();
    }

    public getStatus() {
        return {
            ...redisBase.getStatus(),
            isEnabled: this.isEnabled,
            prefix: this.keyPrefix,
        };
    }

    public async set(key: string, value: string): Promise<string | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.set(prefixedKey, value);
        }) as Promise<string | null>;
    }

    public async setObj<T>(key: string, value: T): Promise<string | null> {
        if (!this.isEnabled) {
            return null;
        }

        try {
            const serializedValue = JSON.stringify(value);
            const prefixedKey = this.addPrefix(key);
            return redisBase.safeExecute(async (client) => {
                return await client.set(prefixedKey, serializedValue);
            }) as Promise<string | null>;
        } catch (error) {
            console.error("Error serializing object for Redis:", error);
            return null;
        }
    }

    public async setEx(key: string, seconds: number, value: string): Promise<string | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.setEx(prefixedKey, seconds, value);
        }) as Promise<string | null>;
    }

    public async setObjEx<T>(key: string, seconds: number, value: T): Promise<string | null> {
        if (!this.isEnabled) {
            return null;
        }

        try {
            const serializedValue = JSON.stringify(value);
            const prefixedKey = this.addPrefix(key);
            return redisBase.safeExecute(async (client) => {
                return await client.setEx(prefixedKey, seconds, serializedValue);
            }) as Promise<string | null>;
        } catch (error) {
            console.error("Error serializing object for Redis setEx:", error);
            return null;
        }
    }

    public async get(key: string): Promise<string | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.get(prefixedKey);
        }) as Promise<string | null>;
    }

    public async getObj<T>(key: string): Promise<T | null> {
        if (!this.isEnabled) {
            return null;
        }

        try {
            const prefixedKey = this.addPrefix(key);
            const serializedValue = (await redisBase.safeExecute(async (client) => {
                return await client.get(prefixedKey);
            })) as string | null;

            if (serializedValue === null) {
                return null;
            }

            return JSON.parse(serializedValue) as T;
        } catch (error) {
            console.error("Error deserializing object from Redis:", error);
            return null;
        }
    }

    public async del(key: string): Promise<number | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.del(prefixedKey);
        }) as Promise<number | null>;
    }

    public async delMultiple(keys: string[]): Promise<number | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKeys = keys.map((key) => this.addPrefix(key));
        return redisBase.safeExecute(async (client) => {
            return await client.del(prefixedKeys);
        }) as Promise<number | null>;
    }

    public async exists(key: string): Promise<number | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.exists(prefixedKey);
        }) as Promise<number | null>;
    }

    public async expire(key: string, seconds: number): Promise<number | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.expire(prefixedKey, seconds);
        }) as Promise<number | null>;
    }

    public async ttl(key: string): Promise<number | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.ttl(prefixedKey);
        }) as Promise<number | null>;
    }

    public async incr(key: string): Promise<number | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.incr(prefixedKey);
        }) as Promise<number | null>;
    }

    public async incrBy(key: string, increment: number): Promise<number | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.incrBy(prefixedKey, increment);
        }) as Promise<number | null>;
    }

    public async decr(key: string): Promise<number | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.decr(prefixedKey);
        }) as Promise<number | null>;
    }

    public async keys(pattern: string): Promise<string[] | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedPattern = this.addPrefix(pattern);
        const result = await redisBase.safeExecute(async (client) => {
            return await client.keys(prefixedPattern);
        });

        // Remove prefix from returned keys for cleaner usage
        if (result) {
            return result.map((key) => this.removePrefix(key));
        }
        return result;
    }

    public async hSet(key: string, field: string, value: string): Promise<number | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.hSet(prefixedKey, field, value);
        }) as Promise<number | null>;
    }

    public async hGet(key: string, field: string): Promise<string | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.hGet(prefixedKey, field);
        }) as Promise<string | null>;
    }

    public async hGetAll(key: string): Promise<Record<string, string> | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.hGetAll(prefixedKey);
        }) as Promise<Record<string, string> | null>;
    }

    public async hDel(key: string, fields: string | string[]): Promise<number | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.hDel(prefixedKey, fields);
        }) as Promise<number | null>;
    }

    public async lPush(key: string, ...elements: string[]): Promise<number | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.lPush(prefixedKey, elements);
        }) as Promise<number | null>;
    }

    public async rPush(key: string, ...elements: string[]): Promise<number | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.rPush(prefixedKey, elements);
        }) as Promise<number | null>;
    }

    public async lPop(key: string): Promise<string | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.lPop(prefixedKey);
        }) as Promise<string | null>;
    }

    public async rPop(key: string): Promise<string | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.rPop(prefixedKey);
        }) as Promise<string | null>;
    }

    public async lRange(key: string, start: number, stop: number): Promise<string[] | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.lRange(prefixedKey, start, stop);
        }) as Promise<string[] | null>;
    }

    public async sAdd(key: string, ...members: string[]): Promise<number | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.sAdd(prefixedKey, members);
        }) as Promise<number | null>;
    }

    public async sMembers(key: string): Promise<string[] | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.sMembers(prefixedKey);
        }) as Promise<string[] | null>;
    }

    public async sRem(key: string, ...members: string[]): Promise<number | null> {
        if (!this.isEnabled) {
            return null;
        }

        const prefixedKey = this.addPrefix(key);
        return redisBase.safeExecute(async (client) => {
            return await client.sRem(prefixedKey, members);
        }) as Promise<number | null>;
    }

    public async safeExecute<T>(
        operation: (client: RedisClientType, addPrefix: (key: string) => string) => Promise<T>
    ): Promise<T | null> {
        if (!this.isEnabled) {
            return null;
        }

        return redisBase.safeExecute(async (client) => {
            return await operation(client, this.addPrefix.bind(this));
        });
    }
}

export { RedisGenericClient };

export const createRedisClient = (prefix: string, isEnabled: boolean = true) => {
    return new RedisGenericClient({ prefix, isEnabled });
};
