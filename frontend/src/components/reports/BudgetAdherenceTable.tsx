import React from 'react';
import { useReportContext } from '../../contexts/ReportContext';

export const BudgetAdherenceTable: React.FC = () => {
  const { snapshot, loading } = useReportContext();

  if (loading || !snapshot) {
    return (
      <div className="report-section-card" style={{ height: '240px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8A8A8A' }}>
        Loading budget adherence...
      </div>
    );
  }

  const rows = snapshot.budgetAdherence || [];

  return (
    <div className="report-section-card">
      <div className="report-section-header-row">
        <h3 className="report-section-title" style={{ marginBottom: 0 }}>
          BUDGET ADHERENCE (PLANNED VS. ACTUAL)
        </h3>
        <span className="report-period-chip">{rows.length} {rows.length === 1 ? 'Category' : 'Categories'}</span>
      </div>

      {rows.length === 0 ? (
        <div style={{ padding: '2rem 0', textAlign: 'center', color: '#8A8A8A' }}>
          No category budgets configured for this reporting window.
        </div>
      ) : (
        <div className="report-table-scroll">
          <table className="report-budget-table">
            <thead>
              <tr>
                <th>CATEGORY</th>
                <th className="align-right">PLANNED BUDGET</th>
                <th className="align-right">ACTUAL SPENT</th>
                <th className="align-right">VARIANCE</th>
                <th>UTILIZATION</th>
                <th className="align-right">STATUS</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row: any) => {
                const isOver = row.status === 'OVER_BUDGET';
                const barWidth = Math.min(100, Math.max(0, Number(row.utilizationPct || 0)));
                const varianceAmt = Math.abs(Math.round(Number(row.variance || 0)));
                return (
                  <tr key={row.category}>
                    <td style={{ color: '#F5F5F5', fontWeight: 500 }}>{row.category}</td>
                    <td className="align-right">₹{Math.round(Number(row.planned || 0)).toLocaleString('en-IN')}</td>
                    <td className="align-right" style={{ color: '#FFFFFF', fontWeight: 600 }}>
                      ₹{Math.round(Number(row.actual || 0)).toLocaleString('en-IN')}
                    </td>
                    <td className="align-right" style={{ color: isOver ? '#E06C6C' : '#63B58A', fontWeight: 600 }}>
                      {isOver ? '-' : '+'}₹{varianceAmt.toLocaleString('en-IN')} {isOver ? 'over' : 'saved'}
                    </td>
                    <td>
                      <div className="budget-table-progress-wrap">
                        <div className="budget-table-progress-bg">
                          <div
                            className="budget-table-progress-fill"
                            style={{
                              width: `${barWidth}%`,
                              background: isOver ? '#E06C6C' : Number(row.utilizationPct) >= 85 ? '#E3B873' : '#63B58A',
                            }}
                          />
                        </div>
                        <span className="budget-table-pct">{Number(row.utilizationPct || 0).toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="align-right">
                      <span className={`report-status-badge ${isOver ? 'over' : 'under'}`}>
                        {isOver ? 'OVER BUDGET' : 'UNDER BUDGET'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
