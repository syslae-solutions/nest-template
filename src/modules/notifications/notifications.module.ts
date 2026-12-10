import { EnvModule } from '@/infrastructure/env/env.module';
import { Module } from '@nestjs/common';
import { ExpoPushNotificationProvider } from './providers/expo.push-notification.provider';
import { PushNotificationProviderContract } from './providers/push-notification.provider.contract';
import { NotificationContract } from './repositories/notification.contract';
import { NotificationRepository } from './repositories/notification.repository';
import { PushDeviceContract } from './repositories/push-device.contract';
import { PushDeviceRepository } from './repositories/push-device.repository';
import { SendPushNotificationService } from './services/send.push-notification.service';
import { FindNotificationsController } from './http/find.notifications.controller';
import { FindNotificationsService } from './services/find.notifications.service';
import { CountUnreadNotificationsController } from './http/count.unread-notifications.controller';
import { CountUnreadNotificationsService } from './services/count.unread-notifications.service';
import { ReadAllNotificationsController } from './http/read-all.notifications.controller';
import { ReadAllNotificationsService } from './services/read-all.notifications.service';
import { ReadNotificationController } from './http/read.notification.controller';
import { ReadNotificationService } from './services/read.notification.service';
import { RegisterPushDeviceController } from './http/register.push-device.controller';
import { RegisterPushDeviceService } from './services/register.push-device.service';
import { UnregisterPushDeviceController } from './http/unregister.push-device.controller';
import { UnregisterPushDeviceService } from './services/unregister.push-device.service';

@Module({
  imports: [EnvModule],
  controllers: [
    FindNotificationsController,
    CountUnreadNotificationsController,
    ReadNotificationController,
    ReadAllNotificationsController,
    RegisterPushDeviceController,
    UnregisterPushDeviceController,
  ],
  providers: [
    FindNotificationsService,
    CountUnreadNotificationsService,
    ReadNotificationService,
    ReadAllNotificationsService,
    RegisterPushDeviceService,
    UnregisterPushDeviceService,
    SendPushNotificationService,
    {
      provide: PushNotificationProviderContract,
      useClass: ExpoPushNotificationProvider,
    },
    { provide: NotificationContract, useClass: NotificationRepository },
    { provide: PushDeviceContract, useClass: PushDeviceRepository },
  ],
  exports: [SendPushNotificationService],
})
export class NotificationsModule {}
