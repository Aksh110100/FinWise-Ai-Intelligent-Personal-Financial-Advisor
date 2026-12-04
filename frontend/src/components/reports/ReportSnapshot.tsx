import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { useReportContext } from '../../contexts/ReportContext';

export const ReportSnapshot: React.FC = () => {
  const { snapshot, loading } = useReportContext();

  if (loading || !snapshot) {
    return (
      <div className="report-snapshot-container">
        <h3 className="report-section-title" style={{ marginBottom: '16px' }}>
          EXECUTIVE FINANCIAL SUMMARY
        </h3>
        <div style={{ color: '#8A8A8A' }}>Loading executive summary...</div>
      </div>
    );
  }

  const { summary, changes } = snapshot;

  const formatCurrency = (amount: number) => {
    const val = Math.round(Number(amount || 0));
    const sign = val < 0 ? '-' : '';
    return `${sign}₹${Math.abs(val).toLocaleString('en-IN')}`;
  };

  const renderTrend = (change: number, invertColors = false, unitSuffix = '%') => {
    const safeChange = Number(change || 0);
    if (Math.abs(safeChange) < 0.1) {
      return (
        <div className="metric-block-trend trend-neutral">
          <Minus size={14} /> 0{unitSuffix} vs previous period
        </div>
      );
    }
    const isPositive = safeChange > 0;
    const isGood = invertColors ? !isPositive : isPositive;
    const prefix = isPositive ? '+' : '-';
    return (
      <div className={`metric-block-trend ${isGood ? 'trend-positive' : 'trend-negative'}`}>
        {isPositive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
        {prefix}
        {Math.abs(safeChange).toFixed(1)}
        {unitSuffix} vs previous period
      </div>
    );
  };

  return (
    <div className="report-snapshot-container">
      <div className="report-section-header-row">
        <h3 className="report-section-title" style={{ marginBottom: 0 }}>
          EXECUTIVE FINANCIAL SUMMARY
        </h3>
        <span className="report-period-chip">{snapshot?.period?.dateRangeLabel || snapshot?.period?.label}</span>
      </div>

      <div className="report-snapshot-grid">
        <div className="report-metric-block">
          <span className="metric-block-label">TOTAL INCOME</span>
          <span className="metric-block-value">{formatCurrency(summary.netIncome)}</span>
          {renderTrend(changes.netIncome)}
        </div>

        <div className="report-metric-block">
          <span className="metric-block-label">TOTAL EXPENSES</span>
          <span className="metric-block-value">{formatCurrency(summary.totalExpenses)}</span>
          {renderTrend(changes.totalExpenses, true)}
        </div>

        <div className="report-metric-block">
          <span className="metric-block-label">NET SAVINGS</span>
          <span className="metric-block-value" style={{ color: Number(summary.savings) >= 0 ? '#D4AF37' : '#E06C6C' }}>
            {formatCurrency(summary.savings)}
          </span>
          {renderTrend(changes.savings)}
        </div>

        <div className="report-metric-block">
          <span className="metric-block-label">SAVINGS RATE</span>
          <span className="metric-block-value">{Number(summary?.savingsRate || 0).toFixed(1)}%</span>
          {renderTrend(changes.savingsRate, false, ' pts')}
        </div>
      </div>
    </div>
  );
};
