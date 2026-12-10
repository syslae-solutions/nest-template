import { Injectable } from '@nestjs/common';
import { SendPushNotification } from '../entities/notification.entity';
import { PushNotificationProviderContract } from '../providers/push-notification.provider.contract';
import { NotificationContract } from '../repositories/notification.contract';
import { PushDeviceContract } from '../repositories/push-device.contract';

@Injectable()
export class SendPushNotificationService {
  constructor(
    private readonly notifications: NotificationContract,
    private readonly devices: PushDeviceContract,
    private readonly provider: PushNotificationProviderContract,
  ) {}

  async execute(input: SendPushNotification) {
    if (!input.userIds.length) return { accepted: 0, failed: 0 };

    const notifications = await this.notifications.createForUsers(input);
    if (!notifications.length) return { accepted: 0, failed: 0 };

    const byUser = new Map(
      notifications.map((notification) => [notification.userId, notification]),
    );
    const devices = await this.devices.findForUsers(input.tenantId, [
      ...byUser.keys(),
    ]);
    const messages = devices.flatMap(({ token, userId }) => {
      const notification = byUser.get(userId);
      return notification
        ? [
            {
              token,
              notificationId: notification.id,
              title: notification.title,
              body: notification.body,
            },
          ]
        : [];
    });

    const { accepted, failed, invalidTokens } =
      await this.provider.send(messages);
    await this.devices.removeInvalid(
      input.tenantId,
      devices.filter(({ token }) => invalidTokens.has(token)),
    );
    return { accepted, failed };
  }
}
