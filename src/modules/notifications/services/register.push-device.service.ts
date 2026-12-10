import { Injectable } from '@nestjs/common';
import { PushDeviceContract } from '../repositories/push-device.contract';

@Injectable()
export class RegisterPushDeviceService {
  constructor(private readonly repository: PushDeviceContract) {}

  execute(tenantId: string, userId: string, token: string) {
    return this.repository.register(tenantId, userId, token);
  }
}
