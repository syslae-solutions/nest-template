import { ConflictException } from '@/common/domain/http.errors';
import { TenantSchemaProvisioner } from '@/infrastructure/tenancy/tenant.schema.provisioner';
import { Injectable } from '@nestjs/common';
import { CreateTenant } from '../entities/tenant.entity';
import { TenantContract } from '../repositories/tenant.contract';

@Injectable()
export class CreateTenantService {
  constructor(
    private readonly tenants: TenantContract,
    private readonly provisioner: TenantSchemaProvisioner,
  ) {}

  async execute(data: CreateTenant) {
    const existingTenant = await this.tenants.findBySlug(data.slug);

    if (existingTenant) {
      throw new ConflictException('Já existe um tenant com esse slug.');
    }

    await this.provisioner.provision(data.slug);
    return this.tenants.create(data);
  }
}
