import { z } from 'zod';

export const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  EXPO_ACCESS_TOKEN: z.string().trim().optional(),
  NODE_ENV: z.string().optional().default('development'),
  PORT: z.coerce.number().optional().default(3333),
});

export type Env = z.infer<typeof envSchema>;
