import { Injectable } from '@nestjs/common';
import { UserContract } from '../repositories/user.contract';

@Injectable()
export class DeleteUserService {
  constructor(private readonly users: UserContract) {}

  async execute(tenantId: string, id: string) {
    await this.users.delete(tenantId, id);
  }
}
