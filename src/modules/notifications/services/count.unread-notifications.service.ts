import { Injectable } from '@nestjs/common';
import { NotificationContract } from '../repositories/notification.contract';

@Injectable()
export class CountUnreadNotificationsService {
  constructor(private readonly repository: NotificationContract) {}

  async execute(tenantId: string, userId: string) {
    return { count: await this.repository.countUnread(tenantId, userId) };
  }
}
