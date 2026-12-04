import React from 'react';
import { useReportContext } from '../../contexts/ReportContext';
import { SpendingDonutCard, BreakdownSlice } from '../dashboard-premium/expenses/SpendingDonutCard';

export const ExpenseDistribution: React.FC = () => {
  const { snapshot, loading } = useReportContext();

  if (loading || !snapshot) {
    return (
      <div className="report-two-col">
        <div
          className="report-section-card"
          style={{ height: '310px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8A8A8A' }}
        >
          Loading category breakdown...
        </div>
        <div
          className="report-section-card"
          style={{ height: '310px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8A8A8A' }}
        >
          Loading payment method split...
        </div>
      </div>
    );
  }

  const categorySlices: BreakdownSlice[] = (snapshot.spendingByCategory || []).map((c: any) => ({
    name: c.category || 'Other',
    amount: Number(c.amount || 0),
    percentage: Number(c.percentage || 0),
    count: Number(c.count || 0),
  }));

  const paymentSlices: BreakdownSlice[] = (snapshot.spendingByPaymentMethod || []).map((p: any) => ({
    name: p.method || 'Other',
    amount: Number(p.amount || 0),
    percentage: Number(p.percentage || 0),
    count: Number(p.count || 0),
  }));

  return (
    <div className="report-two-col">
      <div className="report-section-card">
        <h3 className="report-section-title">TOP SPENDING CATEGORIES</h3>
        <SpendingDonutCard
          slices={categorySlices}
          emptyMessage="No categorized expenses recorded in this period."
          centerLabel="EXPENSES"
        />
      </div>

      <div className="report-section-card">
        <h3 className="report-section-title">PAYMENT METHOD SPLIT</h3>
        <SpendingDonutCard
          slices={paymentSlices}
          emptyMessage="No payment method activity recorded in this period."
          centerLabel="PAYMENTS"
        />
      </div>
    </div>
  );
};
