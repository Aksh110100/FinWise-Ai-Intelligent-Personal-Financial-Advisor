import { prisma } from '../../../config/prisma';
import { toolSuccess, toolError, ToolResult } from './tool.types';
import { getMonthBounds } from './date.utils';

/**
 * financial-summary.tool.ts
 *
 * Retrieves a complete financial overview for the authenticated user using
 * existing FinWise database data. No data is invented.
 */

export interface AccountSnapshot {
  name: string;
  type: string;
  institutionName: string | null;
  balance: number;
}

export interface InvestmentSnapshot {
  name: string;
  symbol: string | null;
  type: string;
  investedAmount: number;
  currentValue: number;
}

export interface InvestmentPlanSnapshot {
  name: string;
  assetType: string;
  plannedAmount: number;
  contributionFreq: string | null;
  status: string;
}

export interface FinancialSummaryData {
  currentMonth: number;
  currentYear: number;
  monthlyIncome: number | null;
  monthlyExpenses: number | null;
  allTimeIncome: number | null;
  allTimeExpenses: number | null;
  monthlySurplus: number | null;
  savingsRate: number | null;     // percentage
  totalSavings: number | null;
  thisMonthSavings: number | null;
  totalInvestments: number | null;
  totalInvestmentCurrentValue: number | null;
  accountBalance: number | null;
  totalBalance: number | null;
  activeGoalCount: number;
  accounts: AccountSnapshot[];
  investments: InvestmentSnapshot[];
  investmentPlans: InvestmentPlanSnapshot[];
  currency: string;
}

export async function getFinancialSummary(userId: string): Promise<ToolResult<FinancialSummaryData>> {
  try {
    const now = new Date();
    const month = now.getUTCMonth() + 1;          // 1–12 UTC matching DashboardService
    const year  = now.getUTCFullYear();

    const { start: monthStart, end: monthEnd } = getMonthBounds(month, year);

    // Run all queries in parallel for performance
    const [
      incomeAgg,
      expenseAgg,
      incomeAllTimeAgg,
      expenseAllTimeAgg,
      savingAllTimeAgg,
      savingThisMonthAgg,
      activeAccounts,
      investments,
      investmentPlans,
      activeGoalCount,
    ] = await Promise.all([
      prisma.income.aggregate({
        where: { userId, date: { gte: monthStart, lt: monthEnd } },
        _sum: { amount: true },
      }),
      prisma.expense.aggregate({
        where: { userId, date: { gte: monthStart, lt: monthEnd } },
        _sum: { amount: true },
      }),
      prisma.income.aggregate({
        where: { userId },
        _sum: { amount: true },
      }),
      prisma.expense.aggregate({
        where: { userId },
        _sum: { amount: true },
      }),
      prisma.saving.aggregate({
        where: { userId },
        _sum: { amount: true },
      }),
      prisma.saving.aggregate({
        where: { userId, date: { gte: monthStart, lt: monthEnd } },
        _sum: { amount: true },
      }),
      prisma.account.findMany({
        where: { userId, isActive: true },
        select: { name: true, type: true, institutionName: true, balance: true },
        orderBy: { balance: 'desc' },
      }),
      prisma.investment.findMany({
        where: { userId },
        select: { name: true, symbol: true, type: true, investedAmount: true, currentValue: true },
        orderBy: { investedAmount: 'desc' },
      }),
      prisma.investmentPlan.findMany({
        where: { userId },
        select: { name: true, assetType: true, plannedAmount: true, contributionFreq: true, status: true },
        orderBy: { plannedAmount: 'desc' },
      }),
      prisma.goal.count({ where: { userId, status: 'ACTIVE' } }),
    ]);

    const monthlyIncome   = incomeAgg._sum.amount   != null ? Number(incomeAgg._sum.amount)   : null;
    const monthlyExpenses = expenseAgg._sum.amount  != null ? Number(expenseAgg._sum.amount)  : null;
    const allTimeIncome   = incomeAllTimeAgg._sum.amount != null ? Number(incomeAllTimeAgg._sum.amount) : null;
    const allTimeExpenses = expenseAllTimeAgg._sum.amount != null ? Number(expenseAllTimeAgg._sum.amount) : null;
    const totalSavings    = savingAllTimeAgg._sum.amount   != null ? Number(savingAllTimeAgg._sum.amount)   : null;
    const thisMonthSavings = savingThisMonthAgg._sum.amount != null ? Number(savingThisMonthAgg._sum.amount) : null;

    const mappedAccounts: AccountSnapshot[] = activeAccounts.map((a) => ({
      name: a.name,
      type: a.type,
      institutionName: a.institutionName,
      balance: Number(a.balance),
    }));

    const mappedInvestments: InvestmentSnapshot[] = investments.map((inv) => ({
      name: inv.name,
      symbol: inv.symbol,
      type: inv.type,
      investedAmount: Number(inv.investedAmount),
      currentValue: Number(inv.currentValue),
    }));

    const mappedPlans: InvestmentPlanSnapshot[] = investmentPlans.map((p) => ({
      name: p.name,
      assetType: p.assetType,
      plannedAmount: Number(p.plannedAmount),
      contributionFreq: p.contributionFreq,
      status: p.status,
    }));

    const totalInvestments = mappedInvestments.length > 0
      ? mappedInvestments.reduce((sum, i) => sum + i.investedAmount, 0)
      : null;
    const totalInvestmentCurrentValue = mappedInvestments.length > 0
      ? mappedInvestments.reduce((sum, i) => sum + i.currentValue, 0)
      : null;
    const accountBalance = mappedAccounts.length > 0
      ? mappedAccounts.reduce((sum, a) => sum + a.balance, 0)
      : null;

    const hasMonthlyData = monthlyIncome != null || monthlyExpenses != null;
    const effectiveIncome = hasMonthlyData ? (monthlyIncome ?? 0) : allTimeIncome;
    const effectiveExpenses = hasMonthlyData ? (monthlyExpenses ?? 0) : allTimeExpenses;

    const monthlySurplus = (effectiveIncome != null && effectiveExpenses != null)
      ? effectiveIncome - effectiveExpenses
      : null;

    // Total Balance mirrors DashboardService: active account balances if accounts exist, otherwise surplus
    const totalBalance = accountBalance != null
      ? accountBalance
      : (monthlySurplus != null ? Math.max(0, monthlySurplus) : null);

    // Savings rate prefers recorded monthly savings, with net monthly surplus fallback
    let savingsRate: number | null = null;
    if (monthlyIncome != null && monthlyIncome > 0) {
      const savedBasis = thisMonthSavings != null && thisMonthSavings > 0
        ? thisMonthSavings
        : Math.max(0, (monthlyIncome ?? 0) - (monthlyExpenses ?? 0));
      savingsRate = parseFloat(((savedBasis / monthlyIncome) * 100).toFixed(1));
    }

    return toolSuccess('financial_summary', {
      currentMonth: month,
      currentYear: year,
      monthlyIncome,
      monthlyExpenses,
      allTimeIncome,
      allTimeExpenses,
      monthlySurplus,
      savingsRate,
      totalSavings,
      thisMonthSavings,
      totalInvestments,
      totalInvestmentCurrentValue,
      accountBalance,
      totalBalance,
      activeGoalCount,
      accounts: mappedAccounts,
      investments: mappedInvestments,
      investmentPlans: mappedPlans,
      currency: 'INR',
    });
  } catch (err: any) {
    console.error('[AI Tool] financial_summary error:', err.message);
    return toolError('financial_summary', 'Could not retrieve your financial summary right now.');
  }
}
