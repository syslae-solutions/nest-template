import { CurrentUser } from '@/modules/auth/infrastructure/decorators/current.user.decorator';
import type { UserPayload } from '@/modules/auth/infrastructure/jwt/jwt.strategy';
import { Controller, Patch } from '@nestjs/common';
import { ReadAllNotificationsService } from '../services/read-all.notifications.service';

@Controller('mobile/notifications/read-all')
export class ReadAllNotificationsController {
  constructor(private readonly service: ReadAllNotificationsService) {}

  @Patch()
  read(@CurrentUser() user: UserPayload) {
    return this.service.execute(user.tenantId, user.sub);
  }
}
