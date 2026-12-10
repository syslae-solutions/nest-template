import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../../prisma/generated/tenant/client';
import { NotFoundException } from '@/common/domain/http.errors';
import { EnvService } from '../env/env.service';
import { PrismaService } from '../database/prisma/prisma.service';
import { tenantSchemaName } from './tenant.schema.name';

@Injectable()
export class TenantPrismaService implements OnModuleDestroy {
  private readonly clients = new Map<string, PrismaClient>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly env: EnvService,
  ) {}

  async forTenant(tenantId: string) {
    const client = await this.findForTenant(tenantId);

    if (!client) {
      throw new NotFoundException('Tenant ativo não encontrado.');
    }

    return client;
  }

  async findForTenant(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId, isActive: true },
      select: { slug: true },
    });

    if (!tenant) {
      return null;
    }

    const schema = tenantSchemaName(tenant.slug);
    const cached = this.clients.get(schema);
    if (cached) return cached;

    const adapter = new PrismaPg(
      {
        connectionString: this.env.get('DATABASE_URL'),
        max: 2,
        connectionTimeoutMillis: 5000,
        idleTimeoutMillis: 30000,
      },
      { schema },
    );
    const client = new PrismaClient({ adapter });
    this.clients.set(schema, client);
    return client;
  }

  async onModuleDestroy() {
    await Promise.all(
      [...this.clients.values()].map((client) => client.$disconnect()),
    );
  }
}
