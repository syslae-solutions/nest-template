import { PrismaService } from '@/infrastructure/database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { PushDevice, PushDeviceContract } from './push-device.contract';

@Injectable()
export class PushDeviceRepository implements PushDeviceContract {
  constructor(private readonly prisma: PrismaService) {}

  async register(tenantId: string, userId: string, token: string) {
    const owner = { tenantId, userId };

    await this.prisma.pushDevice.upsert({
      where: { token },
      create: { token, ...owner },
      update: owner,
    });
  }

  async unregister(tenantId: string, userId: string, token: string) {
    await this.prisma.pushDevice.deleteMany({
      where: { tenantId, userId, token },
    });
  }

  findForUsers(tenantId: string, userIds: string[]) {
    return this.prisma.pushDevice.findMany({
      where: { tenantId, userId: { in: userIds } },
      select: { token: true, userId: true, updatedAt: true },
    });
  }

  async removeInvalid(tenantId: string, devices: PushDevice[]) {
    if (!devices.length) return;

    await this.prisma.pushDevice.deleteMany({
      where: { tenantId, OR: devices },
    });
  }
}
