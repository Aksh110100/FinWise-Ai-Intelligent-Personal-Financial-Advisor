import { toolSuccess, toolError, toolNoData, ToolResult } from './tool.types';
import { ExpenseService } from '../../../services/expense.service';
import { prisma } from '../../../config/prisma';
import { getMonthBounds } from './date.utils';

export interface CategoryBreakdown {
  name: string;
  amount: number;
  transactionCount: number;
  percentage: number;
}

export interface RecentExpenseItem {
  merchant: string;
  category: string;
  amount: number;
  paymentMethod: string;
  date: string;
}

export interface ExpenseAnalysisData {
  period: string;
  totalSpending: number;
  transactionCount: number;
  dailyAverage: number;
  categoryBreakdown: CategoryBreakdown[];
  topCategory: CategoryBreakdown | null;
  recentTransactions: RecentExpenseItem[];
  lowestExpense?: { amount: number; merchant: string; date: Date } | null;
  highestExpense?: { amount: number; merchant: string; date: Date } | null;
  currency: string;
}

export async function getExpenseAnalysis(
  userId: string,
  options: {
    period?: string;
    categoryName?: string;
  } = {}
): Promise<ToolResult<ExpenseAnalysisData | null>> {
  try {
    const now = new Date();
    let start: Date;
    let end: Date;
    let periodLabel = '';

    const period = options.period || 'current_month';

    if (period.startsWith('specific_month_')) {
      const parts = period.split('_');
      const year = parseInt(parts[2], 10);
      const month = parseInt(parts[3], 10);
      const bounds = getMonthBounds(month, year);
      start = bounds.start;
      end = bounds.end;

      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      periodLabel = `${monthNames[month - 1]} ${year}`;
    } else {
      switch (period) {
        case 'previous_month': {
          const prevMonth = now.getUTCMonth() === 0 ? 12 : now.getUTCMonth();
          const prevYear = now.getUTCMonth() === 0 ? now.getUTCFullYear() - 1 : now.getUTCFullYear();
          const bounds = getMonthBounds(prevMonth, prevYear);
          start = bounds.start;
          end = bounds.end;
          periodLabel = 'Previous Month';
          break;
        }
        case 'last_30_days':
          start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 30));
          end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
          periodLabel = 'Last 30 days';
          break;
        case 'last_90_days':
          start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 90));
          end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
          periodLabel = 'Last 90 days';
          break;
        case 'current_month':
        default: {
          const bounds = getMonthBounds(now.getUTCMonth() + 1, now.getUTCFullYear());
          start = bounds.start;
          end = bounds.end;
          const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
          periodLabel = `${monthNames[now.getUTCMonth()]} ${now.getUTCFullYear()} (This Month)`;
          break;
        }
      }
    }

    let summary = await ExpenseService.getSummary(userId, start.toISOString(), end.toISOString());

    // If current_month has no rows, check all-time so user still gets helpful context
    let effectiveFrom: Date | undefined = start;
    let effectiveTo: Date | undefined = end;
    if (summary.transactionCount === 0 && period === 'current_month') {
      const allTimeSummary = await ExpenseService.getSummary(userId);
      if (allTimeSummary.transactionCount > 0) {
        summary = allTimeSummary;
        periodLabel = 'All-Time (no expenses recorded this month)';
        effectiveFrom = undefined;
        effectiveTo = undefined;
      }
    }

    if (summary.transactionCount === 0) {
      return toolNoData('expense_analysis');
    }

    let categoryBreakdown: CategoryBreakdown[] = summary.categoryBreakdown.map((c: any) => ({
      name: c.name,
      amount: parseFloat(Number(c.amount).toFixed(2)),
      transactionCount: c.count || 0,
      percentage: summary.totalSpending > 0
        ? parseFloat(((Number(c.amount) / summary.totalSpending) * 100).toFixed(1))
        : 0,
    }));

    let topCategory = categoryBreakdown[0] || null;
    let totalSpending = summary.totalSpending;
    let transactionCount = summary.transactionCount;
    let dailyAverage = summary.dailyAverage;

    if (options.categoryName) {
      const searchCat = options.categoryName.toLowerCase();
      const specificCat = categoryBreakdown.find((c) => c.name.toLowerCase().includes(searchCat));

      if (specificCat) {
        categoryBreakdown = [specificCat];
        topCategory = specificCat;
        totalSpending = specificCat.amount;
        transactionCount = specificCat.transactionCount;
        dailyAverage = totalSpending / Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86_400_000));
        periodLabel += ` - ${specificCat.name} only`;
      } else {
        return toolNoData('expense_analysis');
      }
    }

    const recentRows = await prisma.expense.findMany({
      where: {
        userId,
        ...(effectiveFrom && effectiveTo ? { date: { gte: effectiveFrom, lt: effectiveTo } } : {}),
        ...(options.categoryName ? { Category: { name: { contains: options.categoryName, mode: 'insensitive' } } } : {}),
      },
      include: { Category: true },
      orderBy: { date: 'desc' },
      take: 10,
    });

    const recentTransactions: RecentExpenseItem[] = recentRows.map((r) => ({
      merchant: r.merchant || r.Category?.name || 'Expense',
      category: r.Category?.name || 'Uncategorized',
      amount: Number(r.amount),
      paymentMethod: r.paymentMethod || 'OTHER',
      date: r.date.toISOString().split('T')[0],
    }));

    return toolSuccess('expense_analysis', {
      period: periodLabel,
      totalSpending: parseFloat(Number(totalSpending).toFixed(2)),
      transactionCount,
      dailyAverage: parseFloat(Number(dailyAverage).toFixed(2)),
      categoryBreakdown,
      topCategory,
      recentTransactions,
      lowestExpense: summary.lowestExpense,
      highestExpense: summary.highestExpense,
      currency: 'INR',
    });
  } catch (err: any) {
    console.error(`[EXPENSE TOOL] ERROR: ${err.message}`);
    return toolError('expense_analysis', 'Could not retrieve your expense data right now.');
  }
}
