import { prisma } from '../config/prisma';

function formatPaymentMethodLabel(method?: string | null): string {
  switch (method) {
    case 'UPI':
      return 'UPI';
    case 'CREDIT_CARD':
      return 'Credit Card';
    case 'DEBIT_CARD':
      return 'Debit Card';
    case 'BANK_TRANSFER':
      return 'Net Banking';
    case 'CASH':
      return 'Cash';
    case 'WALLET':
      return 'Wallet';
    default:
      return 'Other';
  }
}

function getGoalMonthlyPace(g: any, savedAmount: number): number {
  if (g.monthlyContribution != null && Number(g.monthlyContribution) > 0) {
    return Number(g.monthlyContribution);
  }
  const linked = Array.isArray(g.Savings) ? g.Savings : [];
  if (linked.length > 0) {
    const sum = linked.reduce((s: number, item: any) => s + Number(item.amount || 0), 0);
    return sum / Math.max(1, linked.length);
  }
  return savedAmount > 0 ? Math.round(savedAmount / 5) : 0;
}

export interface ReportFilterOptions {
  period?: string;
  comparison?: string;
  startDate?: string;
  endDate?: string;
  reportType?: string;
}

export class ReportsAnalyticsService {
  static async getOverviewSnapshot(
    userId: string,
    periodStr = 'Last 6 Months',
    comparison = 'Previous Period',
    customStartDate?: string,
    customEndDate?: string
  ) {
    const now = new Date();
    const currentYear = now.getUTCFullYear();
    const currentMonth = now.getUTCMonth();

    const getMonthStart = (y: number, m: number) => new Date(Date.UTC(y, m, 1));

    let start: Date;
    let end: Date;
    let resolvedPeriod = periodStr || 'Last 6 Months';

    if (
      (resolvedPeriod === 'Custom Date Range' || resolvedPeriod === 'Custom') &&
      customStartDate &&
      customEndDate
    ) {
      const s = new Date(`${customStartDate}T00:00:00.000Z`);
      const e = new Date(`${customEndDate}T00:00:00.000Z`);
      if (!isNaN(s.getTime()) && !isNaN(e.getTime()) && s <= e) {
        start = s;
        end = new Date(e.getTime() + 86400000); // inclusive end date
        resolvedPeriod = 'Custom Date Range';
      } else {
        start = getMonthStart(currentYear, currentMonth - 5);
        end = getMonthStart(currentYear, currentMonth + 1);
        resolvedPeriod = 'Last 6 Months';
      }
    } else if (resolvedPeriod === 'This Month' || resolvedPeriod === 'Last 1 Month') {
      start = getMonthStart(currentYear, currentMonth);
      end = getMonthStart(currentYear, currentMonth + 1);
    } else if (resolvedPeriod === 'Last Month') {
      start = getMonthStart(currentYear, currentMonth - 1);
      end = getMonthStart(currentYear, currentMonth);
    } else if (resolvedPeriod === 'Last 3 Months') {
      start = getMonthStart(currentYear, currentMonth - 2);
      end = getMonthStart(currentYear, currentMonth + 1);
    } else if (resolvedPeriod === 'Last 6 Months') {
      start = getMonthStart(currentYear, currentMonth - 5);
      end = getMonthStart(currentYear, currentMonth + 1);
    } else if (resolvedPeriod === 'This Year') {
      start = getMonthStart(currentYear, 0);
      end = getMonthStart(currentYear + 1, 0);
    } else {
      start = getMonthStart(currentYear, currentMonth - 5);
      end = getMonthStart(currentYear, currentMonth + 1);
      resolvedPeriod = 'Last 6 Months';
    }

    const inclusiveEndDisplay = new Date(end.getTime() - 1);
    const periodDateRangeLabel = `${start.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    })} – ${inclusiveEndDisplay.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    })}`;

    // Determine previous comparison window
    let prevStart: Date | null = null;
    let prevEnd: Date | null = null;
    if (comparison === 'Previous Year') {
      prevStart = new Date(Date.UTC(start.getUTCFullYear() - 1, start.getUTCMonth(), start.getUTCDate()));
      prevEnd = new Date(Date.UTC(end.getUTCFullYear() - 1, end.getUTCMonth(), end.getUTCDate()));
    } else if (comparison === 'Previous Month') {
      prevStart = getMonthStart(start.getUTCFullYear(), start.getUTCMonth() - 1);
      prevEnd = getMonthStart(start.getUTCFullYear(), start.getUTCMonth());
    } else if (comparison !== 'None') {
      const diffMs = end.getTime() - start.getTime();
      prevStart = new Date(start.getTime() - diffMs);
      prevEnd = start;
    }

    // Fetch core data in parallel (all queries strictly scoped by userId)
    const [
      userRecord,
      allIncomes,
      allExpenses,
      prevIncomeAgg,
      prevExpenseAgg,
      savingsAgg,
      prevSavingsAgg,
      categories,
      budgets,
      goals,
      investments,
      investmentPlans,
    ] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true, email: true },
      }),
      prisma.income.findMany({
        where: { userId, date: { gte: start, lt: end } },
        select: { id: true, source: true, description: true, amount: true, date: true },
        orderBy: { date: 'desc' },
      }),
      prisma.expense.findMany({
        where: { userId, date: { gte: start, lt: end } },
        select: {
          id: true,
          merchant: true,
          description: true,
          amount: true,
          date: true,
          paymentMethod: true,
          categoryId: true,
        },
        orderBy: { date: 'desc' },
      }),
      prevStart && prevEnd
        ? prisma.income.aggregate({ where: { userId, date: { gte: prevStart, lt: prevEnd } }, _sum: { amount: true } })
        : Promise.resolve({ _sum: { amount: null } }),
      prevStart && prevEnd
        ? prisma.expense.aggregate({ where: { userId, date: { gte: prevStart, lt: prevEnd } }, _sum: { amount: true } })
        : Promise.resolve({ _sum: { amount: null } }),
      prisma.saving.aggregate({ where: { userId, date: { gte: start, lt: end } }, _sum: { amount: true } }),
      prevStart && prevEnd
        ? prisma.saving.aggregate({ where: { userId, date: { gte: prevStart, lt: prevEnd } }, _sum: { amount: true } })
        : Promise.resolve({ _sum: { amount: null } }),
      prisma.category.findMany({
        where: { OR: [{ userId }, { isSystem: true }] },
        select: { id: true, name: true },
      }),
      prisma.budget.findMany({
        where: { userId },
        include: { Category: true },
      }),
      prisma.goal.findMany({
        where: { userId },
        include: { Savings: true },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.investment.findMany({
        where: { userId },
        orderBy: { investedAmount: 'desc' },
      }),
      prisma.investmentPlan.findMany({
        where: { userId, status: 'ACTIVE' },
        orderBy: { plannedAmount: 'desc' },
      }),
    ]);

    const catMap = new Map(categories.map((c) => [c.id, c.name]));

    const netIncome = allIncomes.reduce((sum, i) => sum + Number(i.amount || 0), 0);
    const totalExpenses = allExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const netCashFlow = netIncome - totalExpenses;
    const recordedSavings = Number(savingsAgg._sum.amount ?? 0);

    const prevNetIncome = Number(prevIncomeAgg._sum.amount ?? 0);
    const prevTotalExpenses = Number(prevExpenseAgg._sum.amount ?? 0);
    const prevNetCashFlow = prevNetIncome - prevTotalExpenses;
    const prevRecordedSavings = Number(prevSavingsAgg._sum.amount ?? 0);

    // Net Savings = netCashFlow (Income - Expenses) so Savings Rate stays consistent (0–100%)
    const netSavings = netCashFlow;
    const savingsRate = netIncome > 0 ? Number(((netSavings / netIncome) * 100).toFixed(1)) : 0;
    const prevSavingsRate = prevNetIncome > 0 ? Number(((prevNetCashFlow / prevNetIncome) * 100).toFixed(1)) : 0;

    const getChange = (current: number, previous: number) => {
      if (previous === 0) return current > 0 ? 100 : current < 0 ? -100 : 0;
      return Number((((current - previous) / Math.abs(previous)) * 100).toFixed(1));
    };

    const changes = {
      netIncome: getChange(netIncome, prevNetIncome),
      totalExpenses: getChange(totalExpenses, prevTotalExpenses),
      savings: getChange(netSavings, prevNetCashFlow),
      recordedSavings: getChange(recordedSavings, prevRecordedSavings),
      savingsRate: Number((savingsRate - prevSavingsRate).toFixed(1)),
    };

    // ── Cash Flow Series (Month-over-Month or Daily) ────────────────────────
    const spanDays = (end.getTime() - start.getTime()) / 86400000;
    const isMonthly = spanDays > 32;
    const cashFlowMap = new Map<string, { monthKey: string; label: string; in: number; out: number; surplus: number }>();

    if (isMonthly) {
      let cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
      while (cursor < end) {
        const key = `${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, '0')}`;
        const label = cursor.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
        cashFlowMap.set(key, { monthKey: key, label, in: 0, out: 0, surplus: 0 });
        cursor = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1));
      }
    }

    const getBucket = (d: Date) => {
      if (isMonthly) {
        const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
        return { key, label };
      }
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', timeZone: 'UTC' });
      return { key, label };
    };

    allIncomes.forEach((inc) => {
      const b = getBucket(new Date(inc.date));
      if (!cashFlowMap.has(b.key)) {
        cashFlowMap.set(b.key, { monthKey: b.key, label: b.label, in: 0, out: 0, surplus: 0 });
      }
      const entry = cashFlowMap.get(b.key)!;
      entry.in += Number(inc.amount || 0);
      entry.surplus = entry.in - entry.out;
    });

    allExpenses.forEach((exp) => {
      const b = getBucket(new Date(exp.date));
      if (!cashFlowMap.has(b.key)) {
        cashFlowMap.set(b.key, { monthKey: b.key, label: b.label, in: 0, out: 0, surplus: 0 });
      }
      const entry = cashFlowMap.get(b.key)!;
      entry.out += Number(exp.amount || 0);
      entry.surplus = entry.in - entry.out;
    });

    const sortedSeries = Array.from(cashFlowMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, v]) => v);

    // Trim leading empty months (e.g. Jul before Aug seed) so charts start on first active month
    const firstActiveIdx = sortedSeries.findIndex((p) => p.in > 0 || p.out > 0);
    const cashFlowSeries = firstActiveIdx >= 0 ? sortedSeries.slice(firstActiveIdx) : sortedSeries;

    // ── Category & Payment Mode Breakdown ───────────────────────────────────
    const categoryTotals = new Map<string, { amount: number; count: number }>();
    const paymentTotals = new Map<string, { amount: number; count: number }>();

    allExpenses.forEach((exp) => {
      const amt = Number(exp.amount || 0);
      const catName = exp.categoryId && catMap.has(exp.categoryId) ? catMap.get(exp.categoryId)! : 'Other';
      const curCat = categoryTotals.get(catName) || { amount: 0, count: 0 };
      curCat.amount += amt;
      curCat.count += 1;
      categoryTotals.set(catName, curCat);

      const methodLabel = formatPaymentMethodLabel(exp.paymentMethod);
      const curPay = paymentTotals.get(methodLabel) || { amount: 0, count: 0 };
      curPay.amount += amt;
      curPay.count += 1;
      paymentTotals.set(methodLabel, curPay);
    });

    const spendingByCategory = Array.from(categoryTotals.entries())
      .map(([category, v]) => ({
        category,
        amount: v.amount,
        count: v.count,
        percentage: totalExpenses > 0 ? Number(((v.amount / totalExpenses) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    const spendingByPaymentMethod = Array.from(paymentTotals.entries())
      .map(([method, v]) => ({
        method,
        amount: v.amount,
        count: v.count,
        percentage: totalExpenses > 0 ? Number(((v.amount / totalExpenses) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    // ── Budget Adherence (Planned vs Actual across active months in period) ─
    const activePeriodMonths = new Set<string>();
    const expenseActiveMonths = new Set<string>();
    allExpenses.forEach((e) => {
      const d = new Date(e.date);
      expenseActiveMonths.add(`${d.getUTCFullYear()}-${d.getUTCMonth() + 1}`);
    });
    {
      let cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
      while (cursor < end) {
        const key = `${cursor.getUTCFullYear()}-${cursor.getUTCMonth() + 1}`;
        // Include every month in range, or if multi-month range has inactive leading months, count months with activity or matching budgets
        activePeriodMonths.add(key);
        cursor = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1));
      }
    }

    const budgetByCat = new Map<string, { category: string; planned: number; categoryId: string | null }>();
    budgets.forEach((b) => {
      const periodKey = `${b.year}-${b.month}`;
      if (!activePeriodMonths.has(periodKey)) return;
      // For multi-month views, if a month had zero expenses AND is outside active history only skip if no expenses at all? Budgets only exist in Aug–Dec for seeded users so activePeriodMonths intersects cleanly!
      const catName = b.Category?.name || b.name || 'Other';
      const existing = budgetByCat.get(catName) || { category: catName, planned: 0, categoryId: b.categoryId };
      existing.planned += Number(b.amount || 0);
      budgetByCat.set(catName, existing);
    });

    const budgetAdherence = Array.from(budgetByCat.values())
      .map((entry) => {
        const actual = categoryTotals.get(entry.category)?.amount ?? 0;
        const variance = entry.planned - actual;
        const utilizationPct = entry.planned > 0 ? Number(((actual / entry.planned) * 100).toFixed(1)) : 0;
        const status = actual > entry.planned ? 'OVER_BUDGET' : 'UNDER_BUDGET';
        return {
          category: entry.category,
          planned: entry.planned,
          actual,
          variance,
          utilizationPct,
          status,
        };
      })
      .sort((a, b) => b.utilizationPct - a.utilizationPct);

    // ── Goals Snapshot ──────────────────────────────────────────────────────
    const goalProgress = goals.map((g: any) => {
      const targetAmount = Number(g.targetAmount || 0);
      const linkedInPeriod = (g.Savings || [])
        .filter((s: any) => new Date(s.date) < end)
        .reduce((sum: number, s: any) => sum + Number(s.amount || 0), 0);
      const saved = Math.max(Number(g.currentAmount || 0), linkedInPeriod);
      const remainingAmount = Math.max(targetAmount - saved, 0);
      const progress = targetAmount > 0 ? Math.min(100, (saved / targetAmount) * 100) : 0;
      const monthlyPace = getGoalMonthlyPace(g, saved);

      let monthsNeeded: number | null = null;
      let estimatedCompletionDate: string | null = null;
      if (remainingAmount === 0) {
        monthsNeeded = 0;
        estimatedCompletionDate = now.toISOString();
      } else if (monthlyPace > 0) {
        monthsNeeded = Math.ceil(remainingAmount / monthlyPace);
        const est = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + monthsNeeded, 1));
        estimatedCompletionDate = est.toISOString();
      }

      const targetDateIso = g.targetDate ? new Date(g.targetDate).toISOString() : null;
      let status: 'COMPLETED' | 'ON_TRACK' | 'AT_RISK' = 'ON_TRACK';
      if (saved >= targetAmount) {
        status = 'COMPLETED';
      } else if (targetDateIso && estimatedCompletionDate && new Date(estimatedCompletionDate) > new Date(targetDateIso)) {
        status = 'AT_RISK';
      }

      return {
        id: g.id,
        name: g.name,
        category: g.category || 'Personal',
        priority: g.priority || 'MEDIUM',
        targetAmount,
        savedAmount: saved,
        remainingAmount,
        progress: Number(progress.toFixed(1)),
        monthlyContribution: Number(monthlyPace.toFixed(0)),
        targetDate: targetDateIso,
        estimatedCompletionDate,
        monthsNeeded,
        status,
      };
    });

    const overallGoalProgress =
      goalProgress.length > 0
        ? goalProgress.reduce((sum, g) => sum + g.progress, 0) / goalProgress.length
        : 0;

    // ── Investments Portfolio Summary ───────────────────────────────────────
    const totalInvested = investments.reduce((sum, inv) => sum + Number(inv.investedAmount || 0), 0);
    const currentPortfolioValue = investments.reduce(
      (sum, inv) => sum + Number(inv.currentValue ?? inv.investedAmount ?? 0),
      0
    );
    const investmentReturns = currentPortfolioValue - totalInvested;
    const investmentReturnPct =
      totalInvested > 0 ? Number(((investmentReturns / totalInvested) * 100).toFixed(2)) : 0;

    const allocMap = new Map<string, number>();
    investments.forEach((inv) => {
      const val = Number(inv.currentValue ?? inv.investedAmount ?? 0);
      allocMap.set(inv.type, (allocMap.get(inv.type) || 0) + val);
    });
    const investmentAllocation = Array.from(allocMap.entries())
      .map(([type, value]) => ({
        type,
        value,
        percentage: currentPortfolioValue > 0 ? Number(((value / currentPortfolioValue) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.value - a.value);

    const investmentsSummary = {
      totalInvested,
      currentValue: currentPortfolioValue,
      returns: investmentReturns,
      returnPercentage: investmentReturnPct,
      count: investments.length,
      activePlansCount: investmentPlans.length,
      allocation: investmentAllocation,
      holdings: investments.map((inv) => {
        const invAmt = Number(inv.investedAmount || 0);
        const curVal = Number(inv.currentValue ?? invAmt);
        const ret = curVal - invAmt;
        const retPct = invAmt > 0 ? Number(((ret / invAmt) * 100).toFixed(1)) : 0;
        return {
          id: inv.id,
          name: inv.name,
          symbol: inv.symbol,
          type: inv.type,
          investedAmount: invAmt,
          currentValue: curVal,
          returns: ret,
          returnPercentage: retPct,
        };
      }),
      activePlans: investmentPlans.map((p) => ({
        id: p.id,
        name: p.name,
        assetType: p.assetType,
        plannedAmount: Number(p.plannedAmount || 0),
        contributionFreq: p.contributionFreq || 'MONTHLY',
        status: p.status,
      })),
    };

    // ── Financial Health (5 pillars, 100 pts max) ───────────────────────────
    let healthScore = 0;

    let cashFlowStatus = 'No data';
    if (netIncome > 0 || totalExpenses > 0) {
      if (netCashFlow > netIncome * 0.2) {
        healthScore += 20;
        cashFlowStatus = 'Strong';
      } else if (netCashFlow > 0) {
        healthScore += 10;
        cashFlowStatus = 'Good';
      } else {
        cashFlowStatus = 'Needs Attention';
      }
    }

    let savingsStatus = 'No data';
    if (netIncome > 0) {
      if (savingsRate > 20) {
        healthScore += 25;
        savingsStatus = 'Excellent';
      } else if (savingsRate > 10) {
        healthScore += 13;
        savingsStatus = 'Good';
      } else {
        savingsStatus = 'Low';
      }
    }

    let spendingStatus = 'No data';
    if (netIncome > 0) {
      const expPct = (totalExpenses / netIncome) * 100;
      if (expPct < 50) {
        healthScore += 25;
        spendingStatus = 'Excellent';
      } else if (expPct < 80) {
        healthScore += 13;
        spendingStatus = 'Moderate';
      } else {
        spendingStatus = 'High';
      }
    }

    let goalStatus = 'No data';
    if (goalProgress.length > 0) {
      if (overallGoalProgress > 50) {
        healthScore += 15;
        goalStatus = 'On Track';
      } else {
        healthScore += 8;
        goalStatus = 'Building';
      }
    }

    let investmentStatus = 'No data';
    if (investments.length > 0 || investmentPlans.length > 0) {
      if (investments.length >= 2 && investmentReturns >= 0) {
        healthScore += 15;
        investmentStatus = 'Strong';
      } else if (investments.length > 0 && investmentReturns >= 0) {
        healthScore += 10;
        investmentStatus = 'Good';
      } else {
        healthScore += 6;
        investmentStatus = 'Moderate';
      }
    }

    let healthLabel = 'Needs Attention';
    if (healthScore >= 80) healthLabel = 'STRONG POSITION';
    else if (healthScore >= 60) healthLabel = 'GOOD POSITION';
    else if (healthScore >= 40) healthLabel = 'FAIR POSITION';

    // ── Dynamic AI Smart Insights (3–4 data-backed bullets) ─────────────────
    const aiInsights: string[] = [];

    if (spendingByCategory.length > 0) {
      const topCat = spendingByCategory[0];
      let deltaNote = '';
      if (prevStart && prevEnd) {
        const prevExpAll = await prisma.expense.findMany({
          where: { userId, date: { gte: prevStart, lt: prevEnd } },
          select: { categoryId: true, amount: true },
        });
        const prevCatSum = prevExpAll
          .filter((e) => (e.categoryId && catMap.get(e.categoryId)) === topCat.category)
          .reduce((s, e) => s + Number(e.amount || 0), 0);
        if (prevCatSum > 0) {
          const pctDiff = ((topCat.amount - prevCatSum) / prevCatSum) * 100;
          const dir = pctDiff >= 0 ? 'increased' : 'decreased';
          deltaNote = ` (${dir} ${Math.abs(pctDiff).toFixed(1)}% vs previous period)`;
        }
      }
      aiInsights.push(
        `${topCat.category} was your largest expense driver at ₹${Math.round(topCat.amount).toLocaleString('en-IN')} (${topCat.percentage}% of total spending)${deltaNote}.`
      );
    }

    if (netSavings > 0) {
      const overBudgets = budgetAdherence.filter((b) => b.status === 'OVER_BUDGET');
      if (overBudgets.length > 0) {
        const worst = overBudgets[0];
        aiInsights.push(
          `${worst.category} exceeded its planned ₹${Math.round(worst.planned).toLocaleString('en-IN')} budget by ₹${Math.round(Math.abs(worst.variance)).toLocaleString('en-IN')}, while your overall net surplus remains ₹${Math.round(netSavings).toLocaleString('en-IN')}.`
        );
      } else if (budgetAdherence.length > 0) {
        const totalBudgetSaved = budgetAdherence.reduce((s, b) => s + Math.max(0, b.variance), 0);
        aiInsights.push(
          `All ${budgetAdherence.length} tracked budget categories stayed within limits with ₹${Math.round(totalBudgetSaved).toLocaleString('en-IN')} unspent margin and a ${savingsRate}% net savings rate.`
        );
      } else {
        aiInsights.push(
          `You generated a net surplus of ₹${Math.round(netSavings).toLocaleString('en-IN')} (${savingsRate}% savings rate) — strong room to step up systematic SIPs.`
        );
      }
    } else if (totalExpenses > 0) {
      aiInsights.push(
        `Expenses exceeded income by ₹${Math.round(Math.abs(netSavings)).toLocaleString('en-IN')} in this window; trimming discretionary spend by 10% frees up ₹${Math.round(totalExpenses * 0.1).toLocaleString('en-IN')}.`
      );
    }

    const activeAcceleratableGoal = goalProgress.find((g) => g.remainingAmount > 0 && g.monthlyContribution > 0);
    if (activeAcceleratableGoal) {
      const boostAmount = 3000;
      const curMonths = Math.ceil(activeAcceleratableGoal.remainingAmount / activeAcceleratableGoal.monthlyContribution);
      const newMonths = Math.ceil(
        activeAcceleratableGoal.remainingAmount / (activeAcceleratableGoal.monthlyContribution + boostAmount)
      );
      const monthsSaved = Math.max(0, curMonths - newMonths);
      if (monthsSaved > 0) {
        aiInsights.push(
          `Increasing your "${activeAcceleratableGoal.name}" contribution by ₹3,000/month (from ₹${activeAcceleratableGoal.monthlyContribution.toLocaleString('en-IN')} to ₹${(activeAcceleratableGoal.monthlyContribution + boostAmount).toLocaleString('en-IN')}) completes the goal ${monthsSaved} ${monthsSaved === 1 ? 'month' : 'months'} earlier.`
        );
      } else {
        aiInsights.push(
          `"${activeAcceleratableGoal.name}" is ${activeAcceleratableGoal.progress}% funded (₹${Math.round(activeAcceleratableGoal.savedAmount).toLocaleString('en-IN')} of ₹${Math.round(activeAcceleratableGoal.targetAmount).toLocaleString('en-IN')}), projected to finish in ${curMonths} months at current pace.`
        );
      }
    }

    if (investmentsSummary.count > 0) {
      aiInsights.push(
        `Your ₹${Math.round(investmentsSummary.currentValue).toLocaleString('en-IN')} portfolio has generated ${investmentReturns >= 0 ? '+' : '-'}₹${Math.round(Math.abs(investmentReturns)).toLocaleString('en-IN')} (${investmentReturnPct >= 0 ? '+' : ''}${investmentReturnPct}%) across ${investmentsSummary.count} holdings.`
      );
    }

    const spendingSignal =
      aiInsights[0] || 'Not enough transaction history in this period for a spending signal.';

    // Filtered transactions for CSV export & auditability
    const transactions = allExpenses.map((exp) => ({
      id: exp.id,
      date: new Date(exp.date).toISOString().slice(0, 10),
      type: 'EXPENSE' as const,
      title: exp.merchant,
      category: exp.categoryId && catMap.has(exp.categoryId) ? catMap.get(exp.categoryId)! : 'Other',
      paymentMethod: formatPaymentMethodLabel(exp.paymentMethod),
      amount: Number(exp.amount || 0),
    }));

    return {
      user: {
        id: userRecord?.id || userId,
        name: userRecord?.name || 'FinWise User',
        email: userRecord?.email || '',
      },
      generatedAt: now.toISOString(),
      period: { start, end, label: resolvedPeriod, dateRangeLabel: periodDateRangeLabel },
      comparison: { type: comparison },
      summary: {
        netIncome,
        totalExpenses,
        savings: netSavings,
        recordedSavings,
        savingsRate,
        netCashFlow,
      },
      changes,
      cashFlowSeries,
      spendingByCategory,
      spendingByPaymentMethod,
      budgetAdherence,
      spendingSignal,
      aiInsights,
      savingsProgress: {
        overall: overallGoalProgress,
        status: overallGoalProgress >= 100 ? 'Achieved' : 'In Progress',
      },
      goalMomentum: goalProgress,
      investmentsSummary,
      transactions,
      financialHealth: {
        score: healthScore,
        label: healthLabel,
        components: {
          cashFlow: cashFlowStatus,
          savings: savingsStatus,
          spending: spendingStatus,
          goals: goalStatus,
          investments: investmentStatus,
        },
      },
      recentReports: [],
    };
  }

  static generateCSVReport(snapshot: any): string {
    const esc = (val: any) => {
      const s = String(val ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };

    const lines: string[] = [];
    lines.push('FinWise AI Financial Report');
    lines.push(`User,${esc(snapshot.user?.name || '')}`);
    lines.push(`Period,${esc(`${snapshot.period?.label} (${snapshot.period?.dateRangeLabel || ''})`)}`);
    lines.push(`Generated At,${esc(snapshot.generatedAt)}`);
    lines.push('');

    lines.push('EXECUTIVE SUMMARY');
    lines.push('Metric,Value (INR)');
    lines.push(`Total Income,${snapshot.summary?.netIncome ?? 0}`);
    lines.push(`Total Expenses,${snapshot.summary?.totalExpenses ?? 0}`);
    lines.push(`Net Savings,${snapshot.summary?.savings ?? 0}`);
    lines.push(`Savings Rate (%),${snapshot.summary?.savingsRate ?? 0}`);
    lines.push(`Portfolio Value,${snapshot.investmentsSummary?.currentValue ?? 0}`);
    lines.push(`Portfolio Invested,${snapshot.investmentsSummary?.totalInvested ?? 0}`);
    lines.push('');

    lines.push('BUDGET ADHERENCE');
    lines.push('Category,Planned (INR),Actual Spent (INR),Variance (INR),Utilization (%),Status');
    for (const b of snapshot.budgetAdherence || []) {
      lines.push(
        [esc(b.category), b.planned, b.actual, b.variance, `${b.utilizationPct}%`, esc(b.status)].join(',')
      );
    }
    lines.push('');

    lines.push('FILTERED EXPENSE TRANSACTIONS');
    lines.push('Date,Merchant,Category,Payment Method,Amount (INR)');
    for (const t of snapshot.transactions || []) {
      lines.push([esc(t.date), esc(t.title), esc(t.category), esc(t.paymentMethod), t.amount].join(','));
    }

    // UTF-8 BOM for clean Excel rendering of INR symbol / accented characters
    return '\uFEFF' + lines.join('\r\n');
  }
}
