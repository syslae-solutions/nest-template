import { Injectable } from '@nestjs/common';
import { NotificationContract } from '../repositories/notification.contract';

@Injectable()
export class ReadNotificationService {
  constructor(private readonly repository: NotificationContract) {}

  execute(tenantId: string, userId: string, id: string) {
    return this.repository.markAsRead(tenantId, userId, id);
  }
}
