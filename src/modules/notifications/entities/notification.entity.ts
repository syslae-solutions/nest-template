export interface Notification {
  id: string;
  title: string;
  body: string;
  createdAt: Date;
  readAt: Date | null;
}

export interface SendPushNotification {
  tenantId: string;
  userIds: readonly string[];
  eventKey: string;
  title: string;
  body: string;
}
