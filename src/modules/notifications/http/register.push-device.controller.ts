import { CurrentUser } from '@/modules/auth/infrastructure/decorators/current.user.decorator';
import type { UserPayload } from '@/modules/auth/infrastructure/jwt/jwt.strategy';
import { Body, Controller, Put } from '@nestjs/common';
import { PushDeviceDto } from '../dtos/push-device.dto';
import { RegisterPushDeviceService } from '../services/register.push-device.service';

@Controller('mobile/push-notifications/devices')
export class RegisterPushDeviceController {
  constructor(private readonly service: RegisterPushDeviceService) {}

  @Put()
  register(@CurrentUser() user: UserPayload, @Body() { token }: PushDeviceDto) {
    return this.service.execute(user.tenantId, user.sub, token);
  }
}
