import { setValue } from "../../../src/common/redis";
import { SessionStorePort } from "../ports/session-store.port";

export class RedisSessionStoreService implements SessionStorePort {
  constructor(private readonly ttlSeconds?: number) {}

  async store(adminId: string, sessionId: string): Promise<void> {
    const key = `staff:session:${adminId}`;
    await setValue(
      key,
      sessionId,
      this.ttlSeconds ? { ttlSeconds: this.ttlSeconds } : undefined
    );
  }
}
