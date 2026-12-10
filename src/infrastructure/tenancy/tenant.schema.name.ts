import { createHash } from 'node:crypto';

export function tenantSchemaName(slug: string) {
  const digest = createHash('sha256').update(slug).digest('hex');
  return `tenant_${digest.slice(0, 56)}`;
}
