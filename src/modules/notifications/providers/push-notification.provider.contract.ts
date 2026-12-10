export interface PushMessage {
  token: string;
  title: string;
  body: string;
  notificationId: string;
}

export abstract class PushNotificationProviderContract {
  abstract send(messages: PushMessage[]): Promise<{
    accepted: number;
    failed: number;
    invalidTokens: Set<string>;
  }>;
}
