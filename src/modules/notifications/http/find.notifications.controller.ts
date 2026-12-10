import { CurrentUser } from '@/modules/auth/infrastructure/decorators/current.user.decorator';
import type { UserPayload } from '@/modules/auth/infrastructure/jwt/jwt.strategy';
import { Controller, Get, Query } from '@nestjs/common';
import { FindNotificationsDto } from '../dtos/find.notifications.dto';
import { FindNotificationsService } from '../services/find.notifications.service';

@Controller('mobile/notifications')
export class FindNotificationsController {
  constructor(private readonly service: FindNotificationsService) {}

  @Get()
  find(
    @CurrentUser() user: UserPayload,
    @Query() filters: FindNotificationsDto,
  ) {
    return this.service.execute(user.tenantId, user.sub, filters);
  }
}
