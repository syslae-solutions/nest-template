import { Injectable } from '@nestjs/common';
import { FindNotificationsDto } from '../dtos/find.notifications.dto';
import { NotificationContract } from '../repositories/notification.contract';

@Injectable()
export class FindNotificationsService {
  constructor(private readonly repository: NotificationContract) {}

  execute(tenantId: string, userId: string, filters: FindNotificationsDto) {
    const { page, perPage, since } = filters;
    return this.repository.findForUser({
      tenantId,
      userId,
      page,
      perPage,
      since: since ? new Date(since) : undefined,
    });
  }
}
