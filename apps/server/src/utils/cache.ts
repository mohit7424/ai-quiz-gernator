import connection from './queue';

export class CacheService {
  private static redis = connection;
  private static DEFAULT_TTL = 3600;

  static async set(key: string, value: unknown, ttl: number = this.DEFAULT_TTL) {
    const stringValue = JSON.stringify(value);
    await this.redis.set(key, stringValue, 'EX', ttl);
  }

  static async get<T>(key: string): Promise<T | null> {
    const value = await this.redis.get(key);
    if (!value) {
      return null;
    }

    return JSON.parse(value) as T;
  }

  static async del(key: string) {
    await this.redis.del(key);
  }

  static async invalidatePattern(pattern: string) {
    let cursor = '0';

    do {
      const [nextCursor, keys] = await this.redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
      cursor = nextCursor;

      if (keys.length > 0) {
        await this.redis.del(...keys);
      }
    } while (cursor !== '0');
  }
}
