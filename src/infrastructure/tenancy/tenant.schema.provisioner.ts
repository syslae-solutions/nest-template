import { Injectable } from '@nestjs/common';
import { EnvService } from '../env/env.service';
import { migrateTenantSchema } from './tenant.migration.runner';

@Injectable()
export class TenantSchemaProvisioner {
  constructor(private readonly env: EnvService) {}

  provision(slug: string) {
    return migrateTenantSchema(this.env.get('DATABASE_URL'), slug);
  }
}
