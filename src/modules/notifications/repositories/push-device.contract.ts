export interface PushDevice {
  token: string;
  userId: string;
  updatedAt: Date;
}

export abstract class PushDeviceContract {
  abstract register(
    tenantId: string,
    userId: string,
    token: string,
  ): Promise<void>;
  abstract unregister(
    tenantId: string,
    userId: string,
    token: string,
  ): Promise<void>;
  abstract findForUsers(
    tenantId: string,
    userIds: string[],
  ): Promise<PushDevice[]>;
  abstract removeInvalid(
    tenantId: string,
    devices: PushDevice[],
  ): Promise<void>;
}
