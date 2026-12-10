import { CurrentUser } from '@/modules/auth/infrastructure/decorators/current.user.decorator';
import type { UserPayload } from '@/modules/auth/infrastructure/jwt/jwt.strategy';
import { Controller, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import { ReadNotificationService } from '../services/read.notification.service';

@Controller('mobile/notifications/:id/read')
export class ReadNotificationController {
  constructor(private readonly service: ReadNotificationService) {}

  @Patch()
  read(
    @CurrentUser() user: UserPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.execute(user.tenantId, user.sub, id);
  }
}
