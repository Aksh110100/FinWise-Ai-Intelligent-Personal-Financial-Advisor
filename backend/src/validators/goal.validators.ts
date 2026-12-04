import { z } from 'zod';
import { GoalStatus } from '@prisma/client';

export const createGoalSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(255),
  description: z.string().trim().max(1000).optional().nullable(),
  targetAmount: z.coerce.number().positive('Target amount must be positive'),
  currentAmount: z.coerce.number().nonnegative().optional().nullable(),
  monthlyContribution: z.coerce.number().nonnegative().optional().nullable(),
  targetDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid date format',
  }).optional().nullable(),
  category: z.string().optional().nullable(),
  priority: z.enum(['HIGH', 'MEDIUM', 'LOW', 'High', 'Medium', 'Low']).optional().nullable(),
});

export const updateGoalSchema = createGoalSchema.partial().extend({
  status: z.nativeEnum(GoalStatus).optional(),
});

export const addGoalContributionSchema = z.object({
  amount: z.coerce.number().positive('Contribution amount must be positive'),
  date: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid date format',
  }).optional(),
  note: z.string().trim().max(500).optional().nullable(),
});

export type CreateGoalInput = z.infer<typeof createGoalSchema>;
export type UpdateGoalInput = z.infer<typeof updateGoalSchema>;
export type AddGoalContributionInput = z.infer<typeof addGoalContributionSchema>;
