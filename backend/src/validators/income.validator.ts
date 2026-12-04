import { z } from 'zod';
import { IncomeSourceType } from '@prisma/client';

export const createIncomeSchema = z.object({
  amount: z.number().positive('Amount must be positive'),
  source: z.string().trim().min(1, 'Source is required').max(255),
  description: z.string().max(255).optional().nullable(),
  date: z.string().or(z.date()).transform((val) => new Date(val)),
  notes: z.string().max(1000).optional().nullable(),
  recurring: z.boolean().optional().default(false),
  accountId: z.string().optional().nullable(),
  categoryId: z.string().optional().nullable(),
  categoryName: z.string().optional().nullable(),
  sourceType: z.nativeEnum(IncomeSourceType).optional().default(IncomeSourceType.MANUAL),
});

export const updateIncomeSchema = createIncomeSchema.partial();

export const incomeQuerySchema = z.object({
  page: z.string().regex(/^\d+$/).transform(Number).default('1'),
  limit: z.string().regex(/^\d+$/).transform(Number).default('20'),
  search: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  source: z.string().optional(),
  sortBy: z.enum(['date', 'amount', 'createdAt', 'source']).default('date'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const incomeSummaryQuerySchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
});
