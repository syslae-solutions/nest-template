import { Injectable } from '@nestjs/common';
import { NotificationContract } from '../repositories/notification.contract';

@Injectable()
export class ReadAllNotificationsService {
  constructor(private readonly repository: NotificationContract) {}

  async execute(tenantId: string, userId: string) {
    return { count: await this.repository.markAllAsRead(tenantId, userId) };
  }
}
