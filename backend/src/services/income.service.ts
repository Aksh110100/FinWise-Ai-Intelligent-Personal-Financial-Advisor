import { prisma } from '../config/prisma';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { createIncomeSchema, updateIncomeSchema, incomeQuerySchema } from '../validators/income.validator';
import { SavingService } from './saving.service';

async function resolveIncomeCategoryId(userId: string, categoryId?: string | null, categoryName?: string | null) {
  if (categoryId) return categoryId;
  if (!categoryName) return null;

  const cat = await prisma.category.upsert({
    where: {
      userId_name_type: {
        userId,
        name: categoryName,
        type: 'INCOME',
      },
    },
    update: {},
    create: {
      userId,
      name: categoryName,
      type: 'INCOME',
    },
  });
  return cat.id;
}

export class IncomeService {
  static async createIncome(userId: string, data: z.infer<typeof createIncomeSchema>) {
    const categoryId = await resolveIncomeCategoryId(userId, data.categoryId, data.categoryName);
    const description = data.description || data.notes || null;
    const notes = data.notes || data.description || null;

    const income = await prisma.income.create({
      data: {
        userId,
        amount: new Prisma.Decimal(data.amount),
        source: data.source,
        date: data.date,
        description,
        notes,
        accountId: data.accountId || null,
        categoryId,
        sourceType: data.sourceType || 'MANUAL',
        currency: 'INR',
      },
      include: { Category: true },
    });

    await SavingService.syncMonthlySurplusSavings(userId).catch(console.error);
    return income;
  }

  static async getIncomes(userId: string, query: Partial<z.infer<typeof incomeQuerySchema>> = {}) {
    const {
      page = 1,
      limit = 20,
      search,
      from,
      to,
      source,
      sortBy = 'date',
      sortOrder = 'desc',
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.IncomeWhereInput = { userId };

    if (search) {
      where.OR = [
        { source: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { notes: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (source && source !== 'All') {
      where.source = { contains: source, mode: 'insensitive' };
    }

    if (from || to) {
      where.date = {};
      if (from) where.date.gte = new Date(from);
      if (to) where.date.lte = new Date(to);
    }

    const [items, total] = await Promise.all([
      prisma.income.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: { Category: true },
      }),
      prisma.income.count({ where }),
    ]);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async getIncomeById(userId: string, id: string) {
    return await prisma.income.findFirst({
      where: { id, userId },
      include: { Category: true },
    });
  }

  static async updateIncome(userId: string, id: string, data: z.infer<typeof updateIncomeSchema>) {
    const existing = await prisma.income.findFirst({ where: { id, userId } });
    if (!existing) return null;

    const categoryId =
      data.categoryId !== undefined
        ? data.categoryId
        : data.categoryName
          ? await resolveIncomeCategoryId(userId, null, data.categoryName)
          : undefined;

    const updateData: Prisma.IncomeUncheckedUpdateInput = {};
    if (data.amount !== undefined) updateData.amount = new Prisma.Decimal(data.amount);
    if (data.source !== undefined) updateData.source = data.source;
    if (data.date !== undefined) updateData.date = data.date;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.notes !== undefined) updateData.notes = data.notes;
    if (data.accountId !== undefined) updateData.accountId = data.accountId;
    if (categoryId !== undefined) updateData.categoryId = categoryId;
    if (data.sourceType !== undefined) updateData.sourceType = data.sourceType;

    const updated = await prisma.income.update({
      where: { id },
      data: updateData,
      include: { Category: true },
    });

    await SavingService.syncMonthlySurplusSavings(userId).catch(console.error);
    return updated;
  }

  static async deleteIncome(userId: string, id: string) {
    const existing = await prisma.income.findFirst({ where: { id, userId } });
    if (!existing) return false;

    await prisma.income.delete({ where: { id } });
    await SavingService.syncMonthlySurplusSavings(userId).catch(console.error);
    return true;
  }

  static async getSummary(userId: string, dateRange?: { from?: string; to?: string }) {
    const where: Prisma.IncomeWhereInput = { userId };

    if (dateRange?.from || dateRange?.to) {
      where.date = {};
      if (dateRange.from) where.date.gte = new Date(dateRange.from);
      if (dateRange.to) where.date.lte = new Date(dateRange.to);
    }

    const [aggregate, groupedBySource] = await Promise.all([
      prisma.income.aggregate({
        where,
        _sum: { amount: true },
        _count: { id: true },
      }),
      prisma.income.groupBy({
        by: ['source'],
        where,
        _sum: { amount: true },
        _count: { id: true },
        orderBy: { _sum: { amount: 'desc' } },
      }),
    ]);

    const totalIncome = aggregate._sum.amount ? Number(aggregate._sum.amount) : 0;
    const count = aggregate._count.id;

    const sourceBreakdown = groupedBySource.map((group) => ({
      source: group.source,
      amount: group._sum.amount ? Number(group._sum.amount) : 0,
      count: group._count.id,
      percentage:
        totalIncome > 0 && group._sum.amount
          ? Math.round((Number(group._sum.amount) / totalIncome) * 100)
          : 0,
    }));

    return {
      totalIncome,
      count,
      sourceBreakdown,
    };
  }
}
