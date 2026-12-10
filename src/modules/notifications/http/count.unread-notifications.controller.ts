import { CurrentUser } from '@/modules/auth/infrastructure/decorators/current.user.decorator';
import type { UserPayload } from '@/modules/auth/infrastructure/jwt/jwt.strategy';
import { Controller, Get } from '@nestjs/common';
import { CountUnreadNotificationsService } from '../services/count.unread-notifications.service';

@Controller('mobile/notifications/unread-count')
export class CountUnreadNotificationsController {
  constructor(private readonly service: CountUnreadNotificationsService) {}

  @Get()
  count(@CurrentUser() user: UserPayload) {
    return this.service.execute(user.tenantId, user.sub);
  }
}
