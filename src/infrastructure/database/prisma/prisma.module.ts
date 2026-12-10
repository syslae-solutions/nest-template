import { Global, Module } from '@nestjs/common';
import { EnvModule } from '../../env/env.module';
import { TenantPrismaService } from '../../tenancy/tenant.prisma.service';
import { TenantSchemaProvisioner } from '../../tenancy/tenant.schema.provisioner';
import { PrismaService } from './prisma.service';
@Global()
@Module({
  imports: [EnvModule],
  providers: [PrismaService, TenantPrismaService, TenantSchemaProvisioner],
  exports: [PrismaService, TenantPrismaService, TenantSchemaProvisioner],
})
export class PrismaModule {}
