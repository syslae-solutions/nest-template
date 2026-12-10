import { EnvService } from '@/infrastructure/env/env.service';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import {
  PushNotificationProviderContract,
  type PushMessage,
} from './push-notification.provider.contract';

const EXPO_PUSH_ENDPOINT = 'https://exp.host/--/api/v2/push/send';
const BATCH_SIZE = 100;
const ticketResponse = z.object({
  data: z.array(
    z.object({
      status: z.enum(['ok', 'error']),
      details: z.object({ error: z.string().optional() }).optional(),
    }),
  ),
});

@Injectable()
export class ExpoPushNotificationProvider implements PushNotificationProviderContract {
  constructor(private readonly env: EnvService) {}

  async send(messages: PushMessage[]) {
    const accessToken = this.env.get('EXPO_ACCESS_TOKEN');
    const invalidTokens = new Set<string>();
    let accepted = 0;

    for (let offset = 0; offset < messages.length; offset += BATCH_SIZE) {
      const batch = messages.slice(offset, offset + BATCH_SIZE);
      const response = await fetch(EXPO_PUSH_ENDPOINT, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify(
          batch.map(({ token, title, body, notificationId }) => ({
            to: token,
            title,
            body,
            sound: 'default',
            channelId: 'default',
            data: { notificationId, url: 'notifications' },
          })),
        ),
        signal: AbortSignal.timeout(5_000),
      });

      if (!response.ok)
        throw new Error(`Expo Push retornou HTTP ${response.status}.`);

      const { data: tickets } = ticketResponse.parse(await response.json());
      if (tickets.length !== batch.length) {
        throw new Error(
          'Expo Push retornou uma quantidade inesperada de tickets.',
        );
      }

      for (const [index, ticket] of tickets.entries()) {
        if (ticket.status === 'ok') {
          accepted++;
        } else if (ticket.details?.error === 'DeviceNotRegistered') {
          invalidTokens.add(batch[index].token);
        }
      }
    }

    return { accepted, failed: messages.length - accepted, invalidTokens };
  }
}
