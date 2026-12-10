import { HashGenerator } from '@/modules/cryptography/repositories/hash.generator.contract';
import { Injectable } from '@nestjs/common';
import { UpdateUserDto } from '../dtos/update.user.dto';
import { UpdateUser } from '../entities/user.entity';
import { UserContract } from '../repositories/user.contract';
import { withoutUserPassword } from '../utils/user.without.password.util';

@Injectable()
export class UpdateUserService {
  constructor(
    private readonly users: UserContract,
    private readonly hashGenerator: HashGenerator,
  ) {}

  async execute(tenantId: string, id: string, body: UpdateUserDto) {
    const { password: plainPassword, ...data } = body;
    const updateData: UpdateUser = data;

    if (plainPassword) {
      updateData.password = await this.hashGenerator.hash(plainPassword);
    }

    const updatedUser = await this.users.update(tenantId, id, updateData);

    return withoutUserPassword(updatedUser);
  }
}
