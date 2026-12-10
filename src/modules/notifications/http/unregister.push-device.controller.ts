import { CurrentUser } from '@/modules/auth/infrastructure/decorators/current.user.decorator';
import type { UserPayload } from '@/modules/auth/infrastructure/jwt/jwt.strategy';
import { Body, Controller, Delete } from '@nestjs/common';
import { PushDeviceDto } from '../dtos/push-device.dto';
import { UnregisterPushDeviceService } from '../services/unregister.push-device.service';

@Controller('mobile/push-notifications/devices')
export class UnregisterPushDeviceController {
  constructor(private readonly service: UnregisterPushDeviceService) {}

  @Delete()
  unregister(
    @CurrentUser() user: UserPayload,
    @Body() { token }: PushDeviceDto,
  ) {
    return this.service.execute(user.tenantId, user.sub, token);
  }
}
