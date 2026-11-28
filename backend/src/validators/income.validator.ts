import { z } from 'zod';

export const createIncomeSchema = z.object({
  amount: z.number().positive('Amount must be positive'),
  source: z.string().trim().min(1, 'Source is required').max(255),
  date: z.string().or(z.date()).transform((val) => new Date(val)),
  notes: z.string().optional().nullable(),
  description: z.string().optional().nullable(), // Fallback for frontend description
  recurring: z.boolean().optional().default(false),
  accountId: z.string().optional().nullable(),
});

export const updateIncomeSchema = createIncomeSchema.partial();

export const incomeQuerySchema = z.object({
  page: z.string().regex(/^\d+$/).transform(Number).default('1'),
  limit: z.string().regex(/^\d+$/).transform(Number).default('20'),
  from: z.string().optional(),
  to: z.string().optional(),
  source: z.string().optional(),
});
