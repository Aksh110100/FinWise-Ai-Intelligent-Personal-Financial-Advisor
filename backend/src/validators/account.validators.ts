import { z } from 'zod';
import { AccountType } from '@prisma/client';

export const createAccountSchema = z.object({
  name: z.string().min(1, 'Account name is required').max(120),
  type: z.nativeEnum(AccountType),
  institutionName: z.string().max(120).optional().nullable(),
  accountNumberMasked: z.string().max(32).optional().nullable(),
  balance: z.coerce.number().finite(),
  currency: z.string().min(1).max(10).optional().default('INR'),
  isActive: z.boolean().optional().default(true),
});

export const updateAccountSchema = createAccountSchema.partial();

export const accountQuerySchema = z.object({
  search: z.string().optional(),
  type: z.nativeEnum(AccountType).optional(),
  isActive: z.enum(['true', 'false']).optional(),
});

export type CreateAccountInput = z.infer<typeof createAccountSchema>;
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;
export type AccountQuery = z.infer<typeof accountQuerySchema>;
