import { prisma } from '../config/prisma';
import { Prisma, PaymentMethod } from '@prisma/client';
import { SavingService } from './saving.service';

export class ExpenseService {
  static async getOrCreateCategory(userId: string, categoryName: string) {
    let category = await prisma.category.findFirst({
      where: {
        userId,
        name: categoryName,
        type: 'EXPENSE',
      },
    });

    if (!category) {
      category = await prisma.category.create({
        data: {
          userId,
          name: categoryName,
          type: 'EXPENSE',
          isSystem: false,
          isActive: true,
        },
      });
    }

    return category;
  }

  static async createExpense(userId: string, data: any) {
    let categoryId = data.categoryId;

    if (!categoryId && data.categoryName) {
      const category = await this.getOrCreateCategory(userId, data.categoryName);
      categoryId = category.id;
    }

    const expense = await prisma.expense.create({
      data: {
        userId,
        amount: data.amount,
        merchant: data.merchant || data.categoryName || 'Unknown Merchant',
        description: data.description || data.notes || '',
        date: data.date,
        categoryId: categoryId || undefined,
        paymentMethod: data.paymentMethod,
        notes: data.notes,
        source: 'MANUAL',
        currency: 'INR'
      },
      include: {
        Category: true
      }
    });

    await SavingService.syncMonthlySurplusSavings(userId).catch(console.error);

    return expense;
  }

  static async getExpenses(userId: string, query: any) {
    const { page, limit, search, categoryId, paymentMethod, from, to, sortBy, sortOrder } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ExpenseWhereInput = {
      userId,
    };

    if (search) {
      where.OR = [
        { merchant: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { notes: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (categoryId) where.categoryId = categoryId;
    if (query.categoryName) {
      where.Category = { name: query.categoryName };
    }
    if (paymentMethod) where.paymentMethod = paymentMethod;

    if (from || to) {
      where.date = {};
      if (from) where.date.gte = new Date(from);
      if (to) where.date.lt = new Date(to);
    }

    const [items, total] = await Promise.all([
      prisma.expense.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: { Category: true }
      }),
      prisma.expense.count({ where }),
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

  static async getExpenseById(userId: string, id: string) {
    return await prisma.expense.findFirst({
      where: { id, userId },
      include: { Category: true }
    });
  }

  static async updateExpense(userId: string, id: string, data: any) {
    let categoryId = data.categoryId;

    if (data.categoryName && !categoryId) {
      const category = await this.getOrCreateCategory(userId, data.categoryName);
      categoryId = category.id;
    }

    const existing = await prisma.expense.findFirst({ where: { id, userId } });
    if (!existing) return null;

    const updated = await prisma.expense.update({
      where: { id },
      data: {
        amount: data.amount,
        merchant: data.merchant,
        description: data.description,
        notes: data.notes,
        date: data.date,
        categoryId: categoryId || undefined,
        paymentMethod: data.paymentMethod
      },
      include: { Category: true }
    }).catch((e: any) => {
      // Prisma throws P2025 if not found or unauthorized via compound key
      if (e.code === 'P2025') return null;
      throw e;
    });

    if (updated) {
      await SavingService.syncMonthlySurplusSavings(userId).catch(console.error);
    }
    return updated;
  }

  static async deleteExpense(userId: string, id: string) {
    const existing = await prisma.expense.findFirst({ where: { id, userId } });
    if (!existing) return false;

    await prisma.expense.delete({
      where: { id }
    });
    await SavingService.syncMonthlySurplusSavings(userId).catch(console.error);
    return true;
  }

  static async getSummary(userId: string, from?: string, to?: string) {
    const where: Prisma.ExpenseWhereInput = { userId };

    if (from || to) {
      where.date = {};
      if (from) where.date.gte = new Date(from);
      if (to) where.date.lt = new Date(to);
    }

    const expenses = await prisma.expense.findMany({
      where,
      select: { id: true, amount: true, date: true, categoryId: true, Category: { select: { name: true } }, merchant: true },
    });

    const totalSpending = expenses.reduce((sum: number, exp: any) => sum + Number(exp.amount), 0);
    
    // Calculate days for daily average
    let days = 1;
    if (from && to) {
      days = Math.max(1, Math.ceil((new Date(to).getTime() - new Date(from).getTime()) / (1000 * 60 * 60 * 24)));
    }
    const dailyAverage = totalSpending / days;

    // Largest category
    const catMap: Record<string, { amount: number, name: string, count: number }> = {};
    expenses.forEach((e: any) => {
      // Group uncategorized expenses as well
      const catId = e.categoryId || 'uncategorized';
      const catName = e.Category?.name || 'Uncategorized';
      
      if (!catMap[catId]) catMap[catId] = { amount: 0, name: catName, count: 0 };
      catMap[catId].amount += Number(e.amount);
      catMap[catId].count += 1;
    });

    let largestCategory = null;
    let maxAmt = 0;
    const categoryBreakdown = [];
    for (const [id, cat] of Object.entries(catMap)) {
      categoryBreakdown.push({ name: cat.name, amount: cat.amount, count: cat.count });
      if (cat.amount > maxAmt) {
        maxAmt = cat.amount;
        largestCategory = { name: cat.name, amount: cat.amount, count: cat.count };
      }
    }

    // Sort breakdown by amount
    categoryBreakdown.sort((a, b) => b.amount - a.amount);

    let lowestExpense = null;
    let highestExpense = null;
    if (expenses.length > 0) {
      const sortedExpenses = [...expenses].sort((a, b) => Number(a.amount) - Number(b.amount));
      lowestExpense = {
        amount: Number(sortedExpenses[0].amount),
        merchant: sortedExpenses[0].merchant,
        date: sortedExpenses[0].date
      };
      highestExpense = {
        amount: Number(sortedExpenses[sortedExpenses.length - 1].amount),
        merchant: sortedExpenses[sortedExpenses.length - 1].merchant,
        date: sortedExpenses[sortedExpenses.length - 1].date
      };
    }

    return {
      totalSpending,
      dailyAverage,
      largestCategory,
      categoryBreakdown,
      transactionCount: expenses.length,
      lowestExpense,
      highestExpense
    };
  }

  private static getAnalyticsRange(range: string) {
    const now = new Date();
    const endDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));
    let startDate: Date | null = new Date(now);
    let historicalStartDate = new Date(now);
    let comparisonLabel = 'three-month average';

    switch (range.toUpperCase()) {
      case 'THIS_MONTH':
        startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
        historicalStartDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 3, 1, 0, 0, 0, 0));
        comparisonLabel = 'three-month average';
        break;
      case '7D':
        startDate.setDate(now.getDate() - 7);
        startDate.setUTCHours(0, 0, 0, 0);
        historicalStartDate = new Date(startDate);
        historicalStartDate.setDate(historicalStartDate.getDate() - 21);
        comparisonLabel = 'three-week average';
        break;
      case '1M':
        startDate.setMonth(now.getMonth() - 1);
        startDate.setUTCHours(0, 0, 0, 0);
        historicalStartDate = new Date(startDate);
        historicalStartDate.setMonth(historicalStartDate.getMonth() - 3);
        comparisonLabel = 'three-month average';
        break;
      case '3M':
        startDate.setMonth(now.getMonth() - 3);
        startDate.setUTCHours(0, 0, 0, 0);
        historicalStartDate = new Date(startDate);
        historicalStartDate.setMonth(historicalStartDate.getMonth() - 9);
        comparisonLabel = 'three-period average';
        break;
      case '6M':
        startDate.setMonth(now.getMonth() - 6);
        startDate.setUTCHours(0, 0, 0, 0);
        historicalStartDate = new Date(startDate);
        historicalStartDate.setMonth(historicalStartDate.getMonth() - 18);
        comparisonLabel = 'three-period average';
        break;
      case '1Y':
        startDate.setFullYear(now.getFullYear() - 1);
        startDate.setUTCHours(0, 0, 0, 0);
        historicalStartDate = new Date(startDate);
        historicalStartDate.setFullYear(historicalStartDate.getFullYear() - 3);
        comparisonLabel = 'three-year average';
        break;
      case 'ALL':
        startDate = null;
        historicalStartDate = new Date(Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth(), 1));
        comparisonLabel = 'historical average';
        break;
      default:
        startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
        historicalStartDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 3, 1, 0, 0, 0, 0));
        break;
    }

    return { startDate, endDate, historicalStartDate, comparisonLabel };
  }

  static async getSpendingOverview(userId: string, range: string, categoryName?: string, paymentMethod?: string) {
    const { startDate: rangeStart, endDate: rangeEnd } = this.getAnalyticsRange(range);

    const whereClause: any = {
      userId,
    };

    if (rangeStart) {
      whereClause.date = {
        gte: rangeStart,
        lte: rangeEnd
      };
    } else {
      whereClause.date = {
        lte: rangeEnd
      };
    }
    
    if (paymentMethod) {
      whereClause.paymentMethod = paymentMethod;
    }
    
    if (categoryName) {
      const category = await prisma.category.findFirst({
        where: { name: categoryName, userId }
      });
      if (category) {
        whereClause.categoryId = category.id;
      } else {
        // If category requested doesn't exist, we just return empty
        whereClause.categoryId = 'non-existent';
      }
    }

    const expenses = await prisma.expense.findMany({
      where: whereClause,
      include: {
        Category: true
      },
      orderBy: {
        date: 'asc'
      }
    });

    const grouped: Record<string, any> = {};

    expenses.forEach(exp => {
      // Use YYYY-MM-DD
      const dateStr = exp.date.toISOString().split('T')[0];
      if (!grouped[dateStr]) {
        grouped[dateStr] = {
          date: dateStr,
          total: 0,
          expenses: []
        };
      }
      const amt = Number(exp.amount);
      grouped[dateStr].total += amt;
      grouped[dateStr].expenses.push({
        id: exp.id,
        description: exp.description || exp.Category?.name || 'Unknown',
        category: exp.Category?.name || 'Uncategorized',
        amount: amt
      });
    });

    // Fill zero days for continuous ranges
    const effectiveStart = rangeStart
      ? new Date(rangeStart)
      : (expenses.length > 0 ? new Date(expenses[0].date) : new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)));
    let currentDate = new Date(effectiveStart);
    const endDate = expenses.length > 0 && new Date(expenses[expenses.length - 1].date) > rangeEnd
      ? new Date(expenses[expenses.length - 1].date)
      : new Date(rangeEnd);
    const filledData = [];

    while (currentDate <= endDate) {
      const dStr = currentDate.toISOString().split('T')[0];
      if (grouped[dStr]) {
        filledData.push(grouped[dStr]);
      } else {
        filledData.push({
          date: dStr,
          total: 0,
          expenses: []
        });
      }
      currentDate.setDate(currentDate.getDate() + 1);
    }

    return filledData;
  }

  static async getCategoryComparison(userId: string, range: string) {
    const { startDate: rangeStart, endDate, historicalStartDate, comparisonLabel } = this.getAnalyticsRange(range);
    const currentStartDate = rangeStart ?? historicalStartDate;

    const currentExpenses = await prisma.expense.findMany({
      where: {
        userId,
        date: {
          gte: currentStartDate,
          lte: endDate
        }
      },
      include: { Category: true }
    });

    if (!currentExpenses.length) {
      return { status: 'no_data' };
    }

    const catTotals: Record<string, { total: number, name: string }> = {};
    for (const exp of currentExpenses) {
      const catId = exp.categoryId || 'uncategorized';
      const amt = Number(exp.amount);
      if (!catTotals[catId]) {
        catTotals[catId] = { total: 0, name: exp.Category?.name || 'Uncategorized' };
      }
      catTotals[catId].total += amt;
    }

    let topCatId = '';
    let maxAmt = -1;
    for (const [catId, data] of Object.entries(catTotals)) {
      if (data.total > maxAmt) {
        maxAmt = data.total;
        topCatId = catId;
      }
    }

    const currentTotal = maxAmt;
    const categoryName = catTotals[topCatId].name;

    const historicalExpenses = await prisma.expense.findMany({
      where: {
        userId,
        categoryId: topCatId,
        date: {
          gte: historicalStartDate,
          lt: currentStartDate
        }
      }
    });

    if (!historicalExpenses.length) {
      return { status: 'insufficient_history', category: categoryName };
    }

    let historicalTotal = 0;
    for (const exp of historicalExpenses) {
      historicalTotal += Number(exp.amount);
    }

    const historicalAverage = historicalTotal / 3.0;
    
    if (historicalAverage === 0) {
      return { status: 'insufficient_history', category: categoryName };
    }

    const diff = currentTotal - historicalAverage;
    const pct = (diff / historicalAverage) * 100;

    let direction = 'equal';
    if (diff > 0) direction = 'higher';
    else if (diff < 0) direction = 'lower';

    return {
      status: 'success',
      category: categoryName,
      currentPeriod: {
        label: 'Current',
        amount: currentTotal
      },
      comparison: {
        label: comparisonLabel,
        amount: historicalAverage,
        months: 3
      },
      difference: diff,
      percentageDifference: pct,
      direction
    };
  }

  // ════════════════════════════════════════════════════════════════════════════
  // ROOM TO SAVE — 4-level data readiness system
  // ════════════════════════════════════════════════════════════════════════════
  static async getRoomToSave(userId: string) {
    // ── Thresholds ────────────────────────────────────────────────────────────
    const MIN_EXPENSES      = 10;  // LEVEL 2: minimum transactions
    const MIN_MONTHS        = 2;   // LEVEL 2: minimum distinct calendar months
    const FULL_MONTHS       = 3;   // LEVEL 3: months for full analysis
    const LOOK_BACK_MONTHS  = 6;   // how far back to search for expenses

    // ── Opportunity rates (deterministic; substring match, case-insensitive) ──
    const OPPORTUNITY_RATES: Record<string, number> = {
      food:          0.15,
      dining:        0.15,
      shopping:      0.20,
      subscription:  0.25,
      entertainment: 0.20,
      transport:     0.10,
      travel:        0.10,
      housing:       0.00,
      education:     0.05,
      health:        0.00,
    };
    const DEFAULT_RATE = 0.10;

    // ── Fetch all expenses within the look-back window ────────────────────────
    const now       = new Date();
    const startDate = new Date();
    startDate.setMonth(now.getMonth() - LOOK_BACK_MONTHS);

    const expenses = await prisma.expense.findMany({
      where: {
        userId,
        date: { gte: startDate, lte: now },
      },
      select: {
        id:       true,
        amount:   true,
        date:     true,            // ← transaction date, NOT createdAt
        Category: { select: { name: true } },
      },
      orderBy: { date: 'asc' },
    });

    const expenseCount = expenses.length;

    // ── LEVEL 0 — NO DATA ─────────────────────────────────────────────────────
    if (expenseCount === 0) {
      return {
        readiness: {
          status:             'NO_DATA',
          expenseCount:       0,
          monthsWithData:     0,
          minimumExpenses:    MIN_EXPENSES,
          minimumMonths:      MIN_MONTHS,
          fullAnalysisMonths: FULL_MONTHS,
        },
        potentialMonthlySavings: null,
        currency:   'INR',
        categories: [],
      };
    }

    // ── Count DISTINCT calendar months using transaction date ─────────────────
    // Key format: 'YYYY-MM' — one entry per calendar month that has ≥1 expense.
    // 20 expenses all on 2026-09-27 → monthSet = { '2026-09' } → size = 1.
    const monthSet = new Set<string>();
    for (const exp of expenses) {
      const d = new Date(exp.date);
      monthSet.add(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      );
    }
    const monthsWithData = monthSet.size;

    // ── LEVEL 1 — INSUFFICIENT HISTORY ───────────────────────────────────────
    if (expenseCount < MIN_EXPENSES || monthsWithData < MIN_MONTHS) {
      return {
        readiness: {
          status:             'INSUFFICIENT_HISTORY',
          expenseCount,
          monthsWithData,
          minimumExpenses:    MIN_EXPENSES,
          minimumMonths:      MIN_MONTHS,
          fullAnalysisMonths: FULL_MONTHS,
        },
        potentialMonthlySavings: null,
        currency:   'INR',
        categories: [],
      };
    }

    // ── LEVEL 2 / 3 — Build per-category totals ───────────────────────────────
    // Use actual distinct months as divisor (capped at FULL_MONTHS) so the
    // monthly average is always based on real observed months, never inflated.
    const divisor = Math.min(monthsWithData, FULL_MONTHS);

    const catTotals: Record<string, number> = {};
    for (const exp of expenses) {
      const catName = exp.Category?.name || 'Uncategorized';
      catTotals[catName] = (catTotals[catName] ?? 0) + Number(exp.amount);
    }

    // ── Calculate opportunity per category ────────────────────────────────────
    const opportunities: {
      category:        string;
      currentAverage:  number;
      potentialSavings: number;
    }[] = [];
    let totalSavings = 0;

    for (const [catName, total] of Object.entries(catTotals)) {
      const monthlyAverage = total / divisor;
      if (monthlyAverage <= 0) continue;

      let rate = DEFAULT_RATE;
      const lower = catName.toLowerCase();
      for (const [key, val] of Object.entries(OPPORTUNITY_RATES)) {
        if (lower.includes(key)) { rate = val; break; }
      }

      const potential = monthlyAverage * rate;
      if (potential > 0) {
        opportunities.push({
          category:         catName,
          currentAverage:   Math.round(monthlyAverage),
          potentialSavings: Math.round(potential),
        });
        totalSavings += potential;
      }
    }

    // Sort by savings desc, keep top 3
    opportunities.sort((a, b) => b.potentialSavings - a.potentialSavings);
    const topOpportunities = opportunities.slice(0, 3);

    // FULL requires ≥ 3 distinct months; PRELIMINARY requires ≥ 2
    const readinessStatus = monthsWithData >= FULL_MONTHS ? 'FULL' : 'PRELIMINARY';

    return {
      readiness: {
        status:             readinessStatus,
        expenseCount,
        monthsWithData,
        minimumExpenses:    MIN_EXPENSES,
        minimumMonths:      MIN_MONTHS,
        fullAnalysisMonths: FULL_MONTHS,
      },
      potentialMonthlySavings: Math.round(totalSavings),
      currency:   'INR',
      categories: topOpportunities,
    };
  }
}
