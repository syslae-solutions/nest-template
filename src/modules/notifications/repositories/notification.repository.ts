import { PaginationService } from '@/common/pagination/pagination.service';
import { TenantPrismaService } from '@/infrastructure/tenancy/tenant.prisma.service';
import { Injectable } from '@nestjs/common';
import { SendPushNotification } from '../entities/notification.entity';
import {
  FindNotifications,
  NotificationContract,
} from './notification.contract';

@Injectable()
export class NotificationRepository implements NotificationContract {
  constructor(
    private readonly prisma: TenantPrismaService,
    private readonly pagination: PaginationService,
  ) {}

  async createForUsers({
    tenantId,
    userIds,
    ...notification
  }: SendPushNotification) {
    const client = await this.prisma.forTenant(tenantId);
    const users = await client.user.findMany({
      where: { id: { in: [...userIds] } },
      select: { id: true },
    });
    if (!users.length) return [];

    await client.notification.createMany({
      data: users.map(({ id }) => ({ ...notification, userId: id })),
      skipDuplicates: true,
    });

    return client.notification.findMany({
      where: {
        eventKey: notification.eventKey,
        userId: { in: users.map(({ id }) => id) },
      },
      select: { id: true, userId: true, title: true, body: true },
    });
  }

  async findForUser({
    tenantId,
    userId,
    page,
    perPage,
    since,
  }: FindNotifications) {
    const client = await this.prisma.forTenant(tenantId);
    const where = { userId, ...(since ? { createdAt: { gte: since } } : {}) };

    return this.pagination.paginate({
      page,
      perPage,
      query: {
        count: () => client.notification.count({ where }),
        findMany: ({ skip, take }) =>
          client.notification.findMany({
            where,
            select: {
              id: true,
              title: true,
              body: true,
              createdAt: true,
              readAt: true,
            },
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
            skip,
            take,
          }),
      },
    });
  }

  async countUnread(tenantId: string, userId: string) {
    const client = await this.prisma.forTenant(tenantId);
    return client.notification.count({ where: { userId, readAt: null } });
  }

  async markAllAsRead(tenantId: string, userId: string) {
    const client = await this.prisma.forTenant(tenantId);
    const { count } = await client.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });

    return count;
  }

  async markAsRead(tenantId: string, userId: string, id: string) {
    const client = await this.prisma.forTenant(tenantId);
    await client.notification.updateMany({
      where: { id, userId, readAt: null },
      data: { readAt: new Date() },
    });
  }
}
