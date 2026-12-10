import {
  PaginatedResult,
  PaginationParams,
} from '@/common/pagination/pagination.types';
import {
  Notification,
  SendPushNotification,
} from '../entities/notification.entity';

export interface FindNotifications extends PaginationParams {
  tenantId: string;
  userId: string;
  since?: Date;
}

export abstract class NotificationContract {
  abstract createForUsers(
    input: SendPushNotification,
  ): Promise<
    (Pick<Notification, 'id' | 'title' | 'body'> & { userId: string })[]
  >;
  abstract findForUser(
    params: FindNotifications,
  ): Promise<PaginatedResult<Notification>>;
  abstract countUnread(tenantId: string, userId: string): Promise<number>;
  abstract markAllAsRead(tenantId: string, userId: string): Promise<number>;
  abstract markAsRead(
    tenantId: string,
    userId: string,
    id: string,
  ): Promise<void>;
}
