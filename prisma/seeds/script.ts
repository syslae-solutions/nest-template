import { PaginationService } from '@/common/pagination/pagination.service';
import type { Env } from '@/infrastructure/env/env';
import { EnvService } from '@/infrastructure/env/env.service';
import { migrateTenantSchema } from '@/infrastructure/tenancy/tenant.migration.runner';
import { TenantPrismaService } from '@/infrastructure/tenancy/tenant.prisma.service';
import { connectionString, prisma } from '@/lib/prisma';
import { CreateUser, UserRole } from '@/modules/users/entities/user.entity';
import { UserRepository } from '@/modules/users/repositories/user.repository';
import { ConfigService } from '@nestjs/config';
import { hash } from 'bcryptjs';

const tenantPrisma = new TenantPrismaService(
  prisma,
  new EnvService(
    new ConfigService<Env, true>({ DATABASE_URL: connectionString }),
  ),
);
const users = new UserRepository(prisma, tenantPrisma, new PaginationService());

const userNames = [
  'Ana Beatriz Silva',
  'Bruno Henrique Souza',
  'Camila Ferreira Lima',
  'Daniel Oliveira Santos',
  'Eduarda Alves Costa',
  'Felipe Rocha Martins',
  'Gabriela Ribeiro Melo',
  'Henrique Carvalho Gomes',
  'Isabela Nunes Barros',
  'João Pedro Araújo',
  'Karina Monteiro Lopes',
  'Lucas Gabriel Freitas',
  'Mariana Cardoso Pinto',
  'Nicolas Vieira Castro',
  'Olívia Fernandes Reis',
  'Paulo Roberto Correia',
  'Queila Mendes Duarte',
  'Rafael Moreira Teixeira',
  'Sabrina Martins Braga',
  'Thiago Almeida Ramos',
  'Vitória Cristina Moraes',
  'William Barbosa Dias',
  'Yasmin Gonçalves Prado',
  'André Luiz Cavalcante',
  'Bianca Rodrigues Sales',
  'Caio Vinícius Farias',
  'Débora Cristina Pires',
  'Enzo Gabriel Andrade',
  'Fernanda Queiroz Campos',
  'Gustavo Henrique Leal',
  'Helena Machado Tavares',
  'Igor Matheus Cunha',
  'Júlia Vasconcelos Neves',
  'Leonardo Peixoto Borges',
  'Márcia Regina Coelho',
  'Nathan Soares Macedo',
  'Patrícia de Oliveira',
  'Renato Augusto Moura',
  'Sophia Martins Xavier',
  'Talita Cristina Paiva',
  'Vinícius de Castro',
  'Alice Menezes Brito',
  'Bernardo Lopes Amaral',
  'Cecília Ramos Dantas',
  'Diego Fernandes Luz',
  'Emanuelly Rocha Maia',
  'Fábio Júnior Santana',
  'Giovana Almeida Porto',
  'Hugo César de Lima',
  'Larissa Moreira Cruz',
] as const;

async function seedUser({ tenantId, email, ...data }: CreateUser) {
  const existing = await users.findByEmail(email);

  if (existing) {
    if (existing.tenantId !== tenantId) {
      throw new Error(`O e-mail ${email} pertence a outro tenant.`);
    }

    await users.update(tenantId, existing.id, data);
    return;
  }

  await users.create({ ...data, tenantId, email });
}

async function main() {
  await migrateTenantSchema(connectionString, 'default');

  const tenant = await prisma.tenant.upsert({
    where: { slug: 'default' },
    update: {
      name: 'Default Tenant',
      isActive: true,
    },
    create: {
      name: 'Default Tenant',
      slug: 'default',
      isActive: true,
    },
  });

  const passwordHash = await hash('password', 8);

  await seedUser({
    tenantId: tenant.id,
    name: 'Template Admin',
    email: 'admin@syslae.com',
    phone: '85999999999',
    password: passwordHash,
    role: UserRole.admin,
  });

  for (const [index, name] of userNames.entries()) {
    const userNumber = String(index + 1).padStart(2, '0');
    const phoneNumber = String(index + 1).padStart(8, '0');

    await seedUser({
      tenantId: tenant.id,
      name,
      email: `usuario${userNumber}@syslae.com`,
      phone: `859${phoneNumber}`,
      password: passwordHash,
      role: UserRole.member,
    });
  }

  console.info('Seed executado com sucesso.');
  console.info('Tenant slug: default');
  console.info('Admin email: admin@syslae.com');
  console.info('Admin password: password');
  console.info(`${userNames.length} usuários de exemplo criados/atualizados.`);
}

main()
  .catch((error) => {
    console.error('Erro ao executar seed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await Promise.all([tenantPrisma.onModuleDestroy(), prisma.$disconnect()]);
  });
