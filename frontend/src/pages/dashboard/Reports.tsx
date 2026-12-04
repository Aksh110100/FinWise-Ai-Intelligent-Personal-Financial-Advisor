import React, { useEffect, useState } from 'react';
import '../../styles/reports.css';
import '../../styles/expenses.css';
import { ReportHero } from '../../components/reports/ReportHero';
import { ReportControls } from '../../components/reports/ReportControls';
import { ReportSnapshot } from '../../components/reports/ReportSnapshot';
import { CashFlowChart } from '../../components/reports/CashFlowChart';
import { ExpenseDistribution } from '../../components/reports/ExpenseDistribution';
import { BudgetAdherenceTable } from '../../components/reports/BudgetAdherenceTable';
import { SavingsAndGoals } from '../../components/reports/SavingsAndGoals';
import { AIReportInsights } from '../../components/reports/AIReportInsights';
import { FinancialHealthScore } from '../../components/reports/FinancialHealthScore';
import { ReportPreviewArea } from '../../components/reports/ReportPreviewArea';
import { ReportPreviewModal } from '../../components/reports/ReportPreviewModal';
import { ReportProvider, useReportContext } from '../../contexts/ReportContext';

const ReportsContent: React.FC = () => {
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const { error, reportType } = useReportContext();

  const showAll = reportType === 'Full Financial Report';
  const showExpensesAndBudget = showAll || reportType === 'Expense & Budget Summary';
  const showGoalsAndInvestments = showAll || reportType === 'Goals & Investment Report';

  return (
    <div className="reports-page-wrapper">
      <div className="reports-content-grid">
        <ReportHero />
        <ReportControls />

        {error ? (
          <div
            className="report-error-state"
            style={{
              color: '#E74C3C',
              padding: '2rem',
              textAlign: 'center',
              gridColumn: '1 / -1',
              background: '#14171C',
              borderRadius: '12px',
            }}
          >
            {error}
          </div>
        ) : (
          <>
            {/* 2. Executive Financial Summary KPIs */}
            <div className="anim-fade-up delay-1">
              <ReportSnapshot />
            </div>

            {/* 3. Income vs. Expense Cash Flow Comparison */}
            {showExpensesAndBudget && (
              <div className="anim-fade-up delay-2">
                <CashFlowChart />
              </div>
            )}

            {/* 4. Category & Payment Mode Breakdown */}
            {showExpensesAndBudget && (
              <div className="anim-fade-up delay-3">
                <ExpenseDistribution />
              </div>
            )}

            {/* 5. Budget Adherence Table */}
            {showExpensesAndBudget && (
              <div className="anim-fade-up delay-4">
                <BudgetAdherenceTable />
              </div>
            )}

            {/* 6. Goals & Investments Progress */}
            {showGoalsAndInvestments && (
              <div className="anim-fade-up delay-5">
                <SavingsAndGoals />
              </div>
            )}

            {/* 7. FinWise AI Smart Insights & Recommendations */}
            <div className="anim-fade-up delay-6">
              <AIReportInsights />
            </div>

            {/* Health Score & Report Document Preview */}
            {showAll && (
              <>
                <div className="anim-fade-up delay-6">
                  <FinancialHealthScore />
                </div>
                <div className="anim-fade-up delay-7 report-no-print">
                  <ReportPreviewArea onOpenPreview={() => setIsPreviewModalOpen(true)} />
                </div>
              </>
            )}
          </>
        )}
      </div>

      <ReportPreviewModal isOpen={isPreviewModalOpen} onClose={() => setIsPreviewModalOpen(false)} />
    </div>
  );
};

const Reports: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <ReportProvider>
      <ReportsContent />
    </ReportProvider>
  );
};

export default Reports;
