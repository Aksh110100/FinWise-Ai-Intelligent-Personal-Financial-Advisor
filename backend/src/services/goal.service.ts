import { prisma } from '../config/prisma';
import { Prisma, SavingType } from '@prisma/client';
import { CreateGoalInput, UpdateGoalInput, AddGoalContributionInput } from '../validators/goal.validators';

function parseDateOnly(dateStr: string): Date {
  const parts = dateStr.split('-').map(Number);
  if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
    return new Date(Date.UTC(parts[0], parts[1] - 1, 1, 0, 0, 0, 0));
  }
  if (parts.length >= 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
    return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0));
  }
  const parsed = new Date(dateStr);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
}

function mapCategoryToSavingType(category?: string | null): SavingType {
  const c = (category || '').toLowerCase();
  if (c.includes('emerg') || c.includes('safety')) return SavingType.EMERGENCY;
  if (c.includes('travel') || c.includes('lifestyle') || c.includes('vacat')) return SavingType.TRAVEL;
  if (c.includes('educ')) return SavingType.EDUCATION;
  if (c.includes('vehic') || c.includes('car') || c.includes('bike')) return SavingType.VEHICLE;
  if (c.includes('home') || c.includes('house') || c.includes('major')) return SavingType.HOME;
  if (c.includes('retire')) return SavingType.RETIREMENT;
  if (c.includes('personal') || c.includes('electr')) return SavingType.PERSONAL;
  return SavingType.OTHER;
}

function normalizePriority(priority?: string | null): 'HIGH' | 'MEDIUM' | 'LOW' {
  const upper = (priority || 'MEDIUM').toUpperCase();
  if (upper === 'HIGH' || upper === 'MEDIUM' || upper === 'LOW') return upper;
  return 'MEDIUM';
}

function serializeGoal(g: any, contributions: any[] = []) {
  const targetAmount = Number(g.targetAmount);
  const currentAmount = Number(g.currentAmount || 0);
  const contributionsSum = contributions.reduce((sum, s) => sum + Number(s.amount || 0), 0);
  const effectiveSaved = Math.max(currentAmount, contributionsSum);
  const remainingAmount = Math.max(targetAmount - effectiveSaved, 0);
  const progress = targetAmount > 0 ? (effectiveSaved / targetAmount) * 100 : 0;

  return {
    ...g,
    priority: normalizePriority(g.priority),
    targetAmount,
    currentAmount: effectiveSaved,
    monthlyContribution: g.monthlyContribution != null ? Number(g.monthlyContribution) : null,
    savedAmount: effectiveSaved,
    remainingAmount,
    progress: Math.min(progress, 100),
    contributions: contributions.map((c) => ({
      id: c.id,
      amount: Number(c.amount),
      date: c.date,
      note: c.note || null,
      name: c.name,
      createdAt: c.createdAt,
    })),
  };
}

export class GoalService {
  static async createGoal(userId: string, input: CreateGoalInput) {
    const initialSaved = input.currentAmount !== undefined && input.currentAmount !== null ? Number(input.currentAmount) : 0;
    const isCompleted = initialSaved >= Number(input.targetAmount);

    const data: Prisma.GoalCreateInput = {
      User: { connect: { id: userId } },
      name: input.name,
      targetAmount: new Prisma.Decimal(input.targetAmount),
      currentAmount: new Prisma.Decimal(initialSaved),
      monthlyContribution: input.monthlyContribution !== undefined && input.monthlyContribution !== null
        ? new Prisma.Decimal(input.monthlyContribution)
        : null,
      description: input.description ?? null,
      category: input.category ?? 'Personal',
      priority: normalizePriority(input.priority),
      status: isCompleted ? 'COMPLETED' : 'ACTIVE',
    };

    if (input.targetDate) {
      data.targetDate = parseDateOnly(input.targetDate);
    }

    const created = await prisma.$transaction(async (tx) => {
      const goal = await tx.goal.create({ data });
      let contributions: any[] = [];
      if (initialSaved > 0) {
        const initSaving = await tx.saving.create({
          data: {
            userId,
            goalId: goal.id,
            name: `${goal.name} - Initial Deposit`,
            type: mapCategoryToSavingType(goal.category),
            source: 'OTHER',
            amount: new Prisma.Decimal(initialSaved),
            date: new Date(),
            note: 'Initial goal balance',
          },
        });
        contributions = [initSaving];
      }
      return { goal, contributions };
    });

    return serializeGoal(created.goal, created.contributions);
  }

  static async getGoals(userId: string) {
    const goals = await prisma.goal.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        Savings: {
          orderBy: { date: 'desc' },
          select: { id: true, amount: true, date: true, note: true, name: true, createdAt: true },
        },
      },
    });

    return goals.map((g) => {
      const { Savings, ...goalWithoutSavings } = g;
      return serializeGoal(goalWithoutSavings, Savings);
    });
  }

  static async getGoalById(userId: string, id: string) {
    const goal = await prisma.goal.findFirst({
      where: { id, userId },
      include: {
        Savings: {
          orderBy: { date: 'desc' },
          select: { id: true, amount: true, date: true, note: true, name: true, createdAt: true },
        },
      },
    });

    if (!goal) throw new Error('Not found');

    const { Savings, ...goalWithoutSavings } = goal;
    return serializeGoal(goalWithoutSavings, Savings);
  }

  static async updateGoal(userId: string, id: string, input: UpdateGoalInput) {
    const existing = await prisma.goal.findFirst({ where: { id, userId } });
    if (!existing) throw new Error('Not found');

    const data: Prisma.GoalUpdateInput = {};

    if (input.name !== undefined) data.name = input.name;
    if (input.description !== undefined) data.description = input.description;
    if (input.category !== undefined) data.category = input.category;
    if (input.priority !== undefined) data.priority = normalizePriority(input.priority);
    if (input.monthlyContribution !== undefined) {
      data.monthlyContribution = input.monthlyContribution !== null ? new Prisma.Decimal(input.monthlyContribution) : null;
    }

    const nextTarget = input.targetAmount !== undefined ? Number(input.targetAmount) : Number(existing.targetAmount);
    const nextCurrent = input.currentAmount !== undefined
      ? (input.currentAmount !== null ? Number(input.currentAmount) : 0)
      : Number(existing.currentAmount);

    if (input.targetAmount !== undefined) data.targetAmount = new Prisma.Decimal(nextTarget);
    if (input.currentAmount !== undefined) data.currentAmount = new Prisma.Decimal(nextCurrent);

    if (input.status !== undefined) {
      data.status = input.status;
    } else if (nextCurrent >= nextTarget && nextTarget > 0) {
      data.status = 'COMPLETED';
    } else if (existing.status === 'COMPLETED' && nextCurrent < nextTarget) {
      data.status = 'ACTIVE';
    }

    if (input.targetDate !== undefined) {
      data.targetDate = input.targetDate != null ? parseDateOnly(input.targetDate) : null;
    }

    const updated = await prisma.goal.update({
      where: { id },
      data,
      include: {
        Savings: {
          orderBy: { date: 'desc' },
          select: { id: true, amount: true, date: true, note: true, name: true, createdAt: true },
        },
      },
    });

    const { Savings, ...goalWithoutSavings } = updated;
    return serializeGoal(goalWithoutSavings, Savings);
  }

  static async addContribution(userId: string, goalId: string, input: AddGoalContributionInput) {
    const existing = await prisma.goal.findFirst({
      where: { id: goalId, userId },
      include: {
        Savings: {
          orderBy: { date: 'desc' },
          select: { id: true, amount: true, date: true, note: true, name: true, createdAt: true },
        },
      },
    });

    if (!existing) throw new Error('Not found');

    const prevSaved = Math.max(
      Number(existing.currentAmount || 0),
      existing.Savings.reduce((sum, s) => sum + Number(s.amount || 0), 0)
    );
    const nextSaved = prevSaved + Number(input.amount);
    const targetAmount = Number(existing.targetAmount);
    const nextStatus = nextSaved >= targetAmount ? 'COMPLETED' : 'ACTIVE';
    const contribDate = input.date ? parseDateOnly(input.date) : new Date();

    const result = await prisma.$transaction(async (tx) => {
      const contribution = await tx.saving.create({
        data: {
          userId,
          goalId,
          name: `${existing.name} Contribution`,
          type: mapCategoryToSavingType(existing.category),
          source: 'OTHER',
          amount: new Prisma.Decimal(input.amount),
          date: contribDate,
          note: input.note || null,
        },
      });

      const updatedGoal = await tx.goal.update({
        where: { id: goalId },
        data: {
          currentAmount: new Prisma.Decimal(nextSaved),
          status: nextStatus,
        },
        include: {
          Savings: {
            orderBy: { date: 'desc' },
            select: { id: true, amount: true, date: true, note: true, name: true, createdAt: true },
          },
        },
      });

      return { updatedGoal, contribution };
    });

    const { Savings, ...goalWithoutSavings } = result.updatedGoal;
    return {
      goal: serializeGoal(goalWithoutSavings, Savings),
      contribution: {
        id: result.contribution.id,
        amount: Number(result.contribution.amount),
        date: result.contribution.date,
        note: result.contribution.note,
        name: result.contribution.name,
      },
    };
  }

  static async deleteGoal(userId: string, id: string) {
    const existing = await prisma.goal.findFirst({ where: { id, userId } });
    if (!existing) throw new Error('Not found');

    // Savings relation is set to SetNull on delete in Prisma
    await prisma.goal.delete({ where: { id } });
  }
}
