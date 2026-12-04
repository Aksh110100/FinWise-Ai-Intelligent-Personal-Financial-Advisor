import { toolSuccess, toolError, toolNoData, ToolResult } from './tool.types';
import { IncomeService } from '../../../services/income.service';

export interface SourceBreakdown {
  source: string;
  amount: number;
  count: number;
  percentage: number;
}

export interface IncomeAnalysisData {
  period: string;
  totalIncome: number;
  transactionCount: number;
  sourceBreakdown: SourceBreakdown[];
  topSource: SourceBreakdown | null;
  currency: string;
}

export async function getIncomeAnalysis(
  userId: string,
  options: {
    period?: string;
    sourceName?: string;
  } = {}
): Promise<ToolResult<IncomeAnalysisData | null>> {
  try {
    const now = new Date();
    let start = new Date(now);
    let end = new Date(now);
    let periodLabel = 'Current Month';

    start.setMonth(now.getMonth() - 1);

    const summary = await IncomeService.getSummary(userId, {
      from: start.toISOString(),
      to: end.toISOString(),
    });

    if (summary.count === 0) {
      // Check all-time if current month has no data
      const allTimeSummary = await IncomeService.getSummary(userId);
      if (allTimeSummary.count === 0) {
        return toolNoData('income_analysis');
      }
      periodLabel = 'All Time';
      summary.totalIncome = allTimeSummary.totalIncome;
      summary.count = allTimeSummary.count;
      summary.sourceBreakdown = allTimeSummary.sourceBreakdown;
    }

    let sourceBreakdown: SourceBreakdown[] = summary.sourceBreakdown.map((s: any) => ({
      source: s.source,
      amount: parseFloat(Number(s.amount).toFixed(2)),
      count: s.count || 0,
      percentage: s.percentage || 0,
    }));

    let topSource = sourceBreakdown[0] || null;
    let totalIncome = summary.totalIncome;
    let transactionCount = summary.count;

    if (options.sourceName) {
      const search = options.sourceName.toLowerCase();
      const specific = sourceBreakdown.find((s) => s.source.toLowerCase().includes(search));
      if (specific) {
        sourceBreakdown = [specific];
        topSource = specific;
        totalIncome = specific.amount;
        transactionCount = specific.count;
        periodLabel += ` - ${specific.source} only`;
      }
    }

    return toolSuccess('income_analysis', {
      period: periodLabel,
      totalIncome: parseFloat(Number(totalIncome).toFixed(2)),
      transactionCount,
      sourceBreakdown,
      topSource,
      currency: 'INR',
    });
  } catch (err: any) {
    console.error(`[INCOME TOOL] ERROR: ${err.message}`);
    return toolError('income_analysis', 'Could not retrieve your income data right now.');
  }
}
