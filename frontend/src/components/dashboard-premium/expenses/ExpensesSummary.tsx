import React, { useState, useEffect } from 'react';
import { Transaction } from '../../../data/mockTransactions';

interface ExpensesSummaryProps {
  data: any;
  transactions: Transaction[];
}

export const ExpensesSummary: React.FC<ExpensesSummaryProps> = ({ data, transactions }) => {
  const [animatedTotal, setAnimatedTotal] = useState(0);
  const targetTotal = parseFloat(String(data?.overview?.monthlyExpenses || '0').replace(/[^\d.]/g, '')) || 0;

  useEffect(() => {
    if (targetTotal === 0) {
      setAnimatedTotal(0);
      return;
    }

    let startTimestamp: number | null = null;
    let frameId = 0;
    const duration = 500;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setAnimatedTotal(easeProgress * targetTotal);
      if (progress < 1) {
        frameId = window.requestAnimationFrame(step);
      }
    };

    frameId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frameId);
  }, [targetTotal]);

  const dailyAverage = typeof data?.overview?.dailyAverage === 'number'
    ? data.overview.dailyAverage
    : targetTotal / (new Date().getDate() || 1);

  const highestCategory = data?.overview?.largestCategory
    ? {
        category: data.overview.largestCategory.name || 'None',
        amount: `₹${Number(data.overview.largestCategory.amount || 0).toLocaleString('en-IN')}`,
      }
    : (data?.spending && data.spending.length > 0
        ? data.spending.reduce((prev: any, current: any) => {
            const prevAmt = parseFloat(String(prev.amount).replace(/[^\d.]/g, '')) || 0;
            const currAmt = parseFloat(String(current.amount).replace(/[^\d.]/g, '')) || 0;
            return prevAmt > currAmt ? prev : current;
          })
        : { category: 'None', amount: '₹0' });

  const expenseTxsCount = typeof data?.overview?.transactionCount === 'number'
    ? data.overview.transactionCount
    : transactions.filter((t) => t.type === 'expense').length;

  return (
    <div className="expenses-summary-grid">
      <div className="expense-stat-card">
        <span className="expense-stat-label">Total Spending</span>
        <span className="expense-stat-value">
          ₹{Math.round(animatedTotal).toLocaleString('en-IN')}
        </span>
        <div className="expense-stat-subtext">
          <span>Current Period</span>
        </div>
      </div>

      <div className="expense-stat-card">
        <span className="expense-stat-label">Daily Average</span>
        <span className="expense-stat-value">
          ₹{Math.round(dailyAverage).toLocaleString('en-IN')}
        </span>
        <div className="expense-stat-subtext">
          <span>This period</span>
        </div>
      </div>

      <div className="expense-stat-card">
        <span className="expense-stat-label">Largest Category</span>
        <span className="expense-stat-value">
          {highestCategory.amount}
        </span>
        <div className="expense-stat-subtext">
          <span style={{ textTransform: 'capitalize' }}>
            {String(highestCategory.category).toLowerCase()}
          </span>
        </div>
      </div>

      <div className="expense-stat-card">
        <span className="expense-stat-label">Transactions</span>
        <span className="expense-stat-value">
          {expenseTxsCount}
        </span>
        <div className="expense-stat-subtext">
          <span>Recorded expenses</span>
        </div>
      </div>
    </div>
  );
};
