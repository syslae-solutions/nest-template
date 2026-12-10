import {
  ConflictException,
  NotFoundException,
} from '@/common/domain/http.errors';
import { PaginationService } from '@/common/pagination/pagination.service';
import { PrismaService } from '@/infrastructure/database/prisma/prisma.service';
import { TenantPrismaService } from '@/infrastructure/tenancy/tenant.prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../prisma/generated/tenant/client';
import { CreateUser, UpdateUser } from '../entities/user.entity';
import { FindAllUsersParams, UserContract } from './user.contract';

@Injectable()
export class UserRepository implements UserContract {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantPrisma: TenantPrismaService,
    private readonly pagination: PaginationService,
  ) {}

  async create({ tenantId, ...data }: CreateUser) {
    return this.write(tenantId, async (transaction) => {
      const user = await transaction.user.create({ data });

      await transaction.$executeRaw`
        INSERT INTO public."UserLocator" ("tenantId", "userId", "email")
        VALUES (${tenantId}, ${user.id}, ${user.email})
      `;

      return { ...user, tenantId };
    });
  }

  async findById(tenantId: string, id: string) {
    const client = await this.tenantPrisma.forTenant(tenantId);
    const user = await client.user.findUnique({ where: { id } });

    return user ? { ...user, tenantId } : null;
  }

  async findByEmail(email: string) {
    const locator = await this.prisma.userLocator.findUnique({
      where: { email },
      select: { tenantId: true, userId: true },
    });

    if (!locator) return null;

    const { tenantId, userId } = locator;
    const client = await this.tenantPrisma.findForTenant(tenantId);
    if (!client) return null;

    const user = await client.user.findUnique({ where: { id: userId, email } });

    return user ? { ...user, tenantId } : null;
  }

  async findAll({ tenantId, page, perPage }: FindAllUsersParams) {
    const client = await this.tenantPrisma.forTenant(tenantId);
    const result = await this.pagination.paginate({
      page,
      perPage,
      query: {
        count: () => client.user.count(),
        findMany: ({ skip, take }) =>
          client.user.findMany({ orderBy: { createdAt: 'desc' }, skip, take }),
      },
    });

    return {
      ...result,
      data: result.data.map((user) => ({ ...user, tenantId })),
    };
  }

  async update(tenantId: string, id: string, data: UpdateUser) {
    return this.write(tenantId, async (transaction) => {
      const user = await transaction.user.update({ where: { id }, data });

      if (data.email !== undefined) {
        const updated = await transaction.$executeRaw`
          UPDATE public."UserLocator"
          SET "email" = ${user.email}
          WHERE "tenantId" = ${tenantId} AND "userId" = ${id}
        `;

        if (updated !== 1) {
          throw new Error('Localizador do usuário não encontrado.');
        }
      }

      return { ...user, tenantId };
    });
  }

  async delete(tenantId: string, id: string) {
    await this.write(tenantId, async (transaction) => {
      await transaction.user.delete({ where: { id } });

      await transaction.$executeRaw`
        DELETE FROM public."UserLocator"
        WHERE "tenantId" = ${tenantId} AND "userId" = ${id}
      `;
    });
  }

  private async write<T>(
    tenantId: string,
    operation: (transaction: Prisma.TransactionClient) => Promise<T>,
  ) {
    const client = await this.tenantPrisma.forTenant(tenantId);

    try {
      return await client.$transaction(operation);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        const driverError = error.meta?.driverAdapterError;
        const cause =
          driverError instanceof Error ? driverError.cause : undefined;
        const isRawUniqueViolation =
          error.code === 'P2010' &&
          typeof cause === 'object' &&
          cause !== null &&
          'originalCode' in cause &&
          cause.originalCode === '23505';

        if (error.code === 'P2002' || isRawUniqueViolation) {
          throw new ConflictException('Já existe um usuário com esse email.');
        }

        if (error.code === 'P2025') {
          throw new NotFoundException('Usuário não encontrado.');
        }
      }

      throw error;
    }
  }
}
