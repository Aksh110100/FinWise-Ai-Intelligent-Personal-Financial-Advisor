import React from 'react';
import { useReportContext } from '../../contexts/ReportContext';
import { getStoredUser } from '../../utils/auth';

export const ReportHero: React.FC = () => {
  const { snapshot, loading, period, reportType } = useReportContext();
  const storedUser = getStoredUser();

  const userName = snapshot?.user?.name || storedUser?.name || 'FinWise Member';
  const dateRangeLabel = snapshot?.period?.dateRangeLabel || period;
  const generatedStr = snapshot?.generatedAt
    ? new Date(snapshot.generatedAt).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

  const getCashFlowDisplay = () => {
    if (loading || !snapshot) return { val: 'Loading...', color: '' };
    const { netCashFlow } = snapshot.summary;
    const isPos = netCashFlow >= 0;
    return {
      val: `${isPos ? '+' : '-'}₹${Math.abs(Math.round(netCashFlow)).toLocaleString('en-IN')}`,
      color: isPos ? 'text-emerald' : 'text-rose',
    };
  };

  const getSavingsRateDisplay = () => {
    if (loading || !snapshot) return 'Loading...';
    return `${Number(snapshot?.summary?.savingsRate || 0).toFixed(1)}%`;
  };

  const cashFlow = getCashFlowDisplay();

  return (
    <div className="report-hero-section">
      <div className="report-hero-left">
        <span className="report-eyebrow">Financial Intelligence / {reportType}</span>
        <h1 className="report-hero-title">EXECUTIVE FINANCIAL REPORT</h1>
        <p className="report-hero-subtitle">
          Prepared for <strong style={{ color: '#F5F5F5' }}>{userName}</strong> · Reporting Period:{' '}
          <strong style={{ color: '#D4AF37' }}>{dateRangeLabel}</strong> · Generated {generatedStr}
        </p>
      </div>

      <div className="report-hero-right">
        <div className="report-summary-indicator">
          <div className="summary-indicator-block">
            <span className="summary-indicator-label">Timeframe</span>
            <span className="summary-indicator-value" style={{ fontSize: '0.9rem', marginTop: '4px' }}>
              {period.toUpperCase()}
            </span>
          </div>
          <div className="summary-indicator-block">
            <span className="summary-indicator-label">Net Cash Flow</span>
            <span className={`summary-indicator-value ${cashFlow.color}`}>{cashFlow.val}</span>
          </div>
          <div className="summary-indicator-block">
            <span className="summary-indicator-label">Savings Rate</span>
            <span className="summary-indicator-value">{getSavingsRateDisplay()}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
