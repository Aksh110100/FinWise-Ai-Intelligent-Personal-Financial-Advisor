import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { CreateAccountInput, UpdateAccountInput, AccountQuery } from '../validators/account.validators';

export class AccountService {
  static async createAccount(userId: string, data: CreateAccountInput) {
    return prisma.account.create({
      data: {
        userId,
        name: data.name.trim(),
        type: data.type,
        institutionName: data.institutionName?.trim() || null,
        accountNumberMasked: data.accountNumberMasked?.trim() || null,
        balance: new Prisma.Decimal(data.balance),
        currency: data.currency || 'INR',
        isActive: data.isActive ?? true,
      },
    });
  }

  static async getAccounts(userId: string, query: AccountQuery = {}) {
    const where: Prisma.AccountWhereInput = { userId };

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { institutionName: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    if (query.type) {
      where.type = query.type;
    }

    if (query.isActive !== undefined) {
      where.isActive = query.isActive === 'true';
    }

    const items = await prisma.account.findMany({
      where,
      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
    });

    const totalBalance = items
      .filter((a) => a.isActive)
      .reduce((sum, a) => sum + Number(a.balance), 0);

    return { items, totalBalance };
  }

  static async getAccountById(userId: string, id: string) {
    return prisma.account.findFirst({
      where: { id, userId },
    });
  }

  static async updateAccount(userId: string, id: string, data: UpdateAccountInput) {
    const existing = await prisma.account.findFirst({ where: { id, userId } });
    if (!existing) throw new Error('Account not found');

    const updateData: Prisma.AccountUpdateInput = {};
    if (data.name !== undefined) updateData.name = data.name.trim();
    if (data.type !== undefined) updateData.type = data.type;
    if (data.institutionName !== undefined) updateData.institutionName = data.institutionName?.trim() || null;
    if (data.accountNumberMasked !== undefined) updateData.accountNumberMasked = data.accountNumberMasked?.trim() || null;
    if (data.balance !== undefined) updateData.balance = new Prisma.Decimal(data.balance);
    if (data.currency !== undefined) updateData.currency = data.currency;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;

    return prisma.account.update({
      where: { id },
      data: updateData,
    });
  }

  static async deleteAccount(userId: string, id: string) {
    const existing = await prisma.account.findFirst({ where: { id, userId } });
    if (!existing) throw new Error('Account not found');

    // Financial history (Expenses, Incomes, Savings, Investments) uses onDelete: SetNull
    await prisma.account.delete({ where: { id } });
    return { success: true };
  }
}
