import { prisma } from '../config/prisma';
import { Prisma } from '@prisma/client';

export class IncomeService {
  static async createIncome(userId: string, data: any) {
    const description = data.description || data.notes || null;
    const notes = data.notes || data.description || null;
    return await prisma.income.create({
      data: {
        userId,
        amount: new Prisma.Decimal(data.amount),
        source: data.source,
        date: data.date,
        description,
        notes,
        accountId: data.accountId || null,
        categoryId: data.categoryId || null,
        currency: 'INR',
      },
    });
  }

  static async getIncomes(userId: string, query: any = {}) {
    const { page = 1, limit = 20, from, to, source } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.IncomeWhereInput = { userId };
    if (source) {
      where.source = { contains: source, mode: 'insensitive' };
    }
    if (from || to) {
      where.date = {};
      if (from) where.date.gte = new Date(from);
      if (to) where.date.lt = new Date(to);
    }

    const [items, total] = await Promise.all([
      prisma.income.findMany({
        where,
        skip,
        take: limit,
        orderBy: { date: 'desc' },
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
    });
  }

  static async updateIncome(userId: string, id: string, data: any) {
    const existing = await prisma.income.findFirst({ where: { id, userId } });
    if (!existing) return null;

    const updateData: any = {};
    if (data.amount !== undefined) updateData.amount = new Prisma.Decimal(data.amount);
    if (data.source !== undefined) updateData.source = data.source;
    if (data.date !== undefined) updateData.date = data.date;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.notes !== undefined) updateData.notes = data.notes;

    return await prisma.income.update({
      where: { id },
      data: updateData,
    });
  }

  static async deleteIncome(userId: string, id: string) {
    const existing = await prisma.income.findFirst({ where: { id, userId } });
    if (!existing) return false;

    await prisma.income.delete({ where: { id } });
    return true;
  }
}
