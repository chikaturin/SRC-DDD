export interface SessionStorePort {
  store(identifier: string, sessionId: string): Promise<void>;
}

