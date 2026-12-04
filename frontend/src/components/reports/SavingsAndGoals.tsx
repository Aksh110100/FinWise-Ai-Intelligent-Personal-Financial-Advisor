import React from 'react';
import { useReportContext } from '../../contexts/ReportContext';

function formatINR(value: number): string {
  return `₹${Math.round(Number(value || 0)).toLocaleString('en-IN')}`;
}

export const SavingsAndGoals: React.FC = () => {
  const { snapshot, loading } = useReportContext();

  if (loading || !snapshot) {
    return (
      <div className="report-two-col">
        <div
          className="report-section-card"
          style={{ height: '320px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8A8A8A' }}
        >
          Loading goals snapshot...
        </div>
        <div
          className="report-section-card"
          style={{ height: '320px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8A8A8A' }}
        >
          Loading investment portfolio...
        </div>
      </div>
    );
  }

  const goals = snapshot.goalMomentum || [];
  const inv = snapshot.investmentsSummary || {
    totalInvested: 0,
    currentValue: 0,
    returns: 0,
    returnPercentage: 0,
    count: 0,
    allocation: [],
    holdings: [],
    activePlans: [],
  };
  const isGain = Number(inv.returns || 0) >= 0;

  return (
    <div className="report-two-col">
      {/* Left Card: Goals Snapshot */}
      <div className="report-section-card">
        <div className="report-section-header-row">
          <h3 className="report-section-title" style={{ marginBottom: 0 }}>
            GOALS SNAPSHOT
          </h3>
          <span className="report-period-chip">{goals.length} {goals.length === 1 ? 'Goal' : 'Goals'}</span>
        </div>

        {goals.length === 0 ? (
          <div style={{ padding: '2.5rem 0', color: '#8A8A8A', textAlign: 'center' }}>
            No active financial goals yet.
          </div>
        ) : (
          <div className="report-goals-list">
            {goals.map((goal: any) => {
              const estDate = goal.estimatedCompletionDate
                ? new Date(goal.estimatedCompletionDate).toLocaleDateString('en-US', {
                    month: 'short',
                    year: 'numeric',
                    timeZone: 'UTC',
                  })
                : goal.targetDate
                ? new Date(goal.targetDate).toLocaleDateString('en-US', {
                    month: 'short',
                    year: 'numeric',
                    timeZone: 'UTC',
                  })
                : 'TBD';

              const statusClass =
                goal.status === 'COMPLETED' ? 'under' : goal.status === 'AT_RISK' ? 'over' : 'gold';

              return (
                <div key={goal.id} className="report-goal-card">
                  <div className="report-goal-top">
                    <div>
                      <div className="report-goal-name">{goal.name}</div>
                      <div className="report-goal-sub">
                        {formatINR(goal.savedAmount)} of {formatINR(goal.targetAmount)} saved
                      </div>
                    </div>
                    <span className={`report-status-badge ${statusClass}`}>
                      {String(goal.status || 'ON_TRACK').replace('_', ' ')}
                    </span>
                  </div>

                  <div className="budget-table-progress-wrap" style={{ margin: '10px 0 8px' }}>
                    <div className="budget-table-progress-bg">
                      <div
                        className="budget-table-progress-fill"
                        style={{
                          width: `${Math.min(100, Number(goal.progress || 0))}%`,
                          background: goal.progress >= 100 ? '#63B58A' : '#D4AF37',
                        }}
                      />
                    </div>
                    <span className="budget-table-pct">{Number(goal.progress || 0).toFixed(1)}%</span>
                  </div>

                  <div className="report-goal-meta">
                    <span>
                      Monthly Pace:{' '}
                      <strong style={{ color: '#EFEFEF' }}>
                        {goal.monthlyContribution > 0 ? `${formatINR(goal.monthlyContribution)}/mo` : 'Not set'}
                      </strong>
                    </span>
                    <span>
                      Est. Completion: <strong style={{ color: '#D4AF37' }}>{estDate}</strong>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Card: Investment Portfolio Summary */}
      <div className="report-section-card">
        <div className="report-section-header-row">
          <h3 className="report-section-title" style={{ marginBottom: 0 }}>
            INVESTMENT PORTFOLIO SUMMARY
          </h3>
          <span className="report-period-chip">{inv.count || 0} Holdings</span>
        </div>

        {inv.count === 0 ? (
          <div style={{ padding: '2.5rem 0', color: '#8A8A8A', textAlign: 'center' }}>
            No investment holdings recorded yet.
          </div>
        ) : (
          <div className="report-portfolio-wrap">
            <div className="report-portfolio-kpis">
              <div className="report-mini-kpi">
                <span className="report-mini-kpi-label">INVESTED</span>
                <span className="report-mini-kpi-val">{formatINR(inv.totalInvested)}</span>
              </div>
              <div className="report-mini-kpi">
                <span className="report-mini-kpi-label">CURRENT VALUE</span>
                <span className="report-mini-kpi-val" style={{ color: '#D4AF37' }}>
                  {formatINR(inv.currentValue)}
                </span>
              </div>
              <div className="report-mini-kpi">
                <span className="report-mini-kpi-label">TOTAL RETURNS</span>
                <span className="report-mini-kpi-val" style={{ color: isGain ? '#63B58A' : '#E06C6C' }}>
                  {isGain ? '+' : '-'}
                  {formatINR(Math.abs(inv.returns))} ({isGain ? '+' : ''}
                  {inv.returnPercentage}%)
                </span>
              </div>
            </div>

            {inv.allocation?.length > 0 && (
              <div className="report-alloc-section">
                <div className="report-sub-label">ASSET ALLOCATION</div>
                <div className="report-alloc-bars">
                  {inv.allocation.map((a: any) => (
                    <div key={a.type} className="report-alloc-row">
                      <span className="report-alloc-name">{String(a.type).replace('_', ' ')}</span>
                      <div className="budget-table-progress-bg" style={{ flex: 1 }}>
                        <div
                          className="budget-table-progress-fill"
                          style={{ width: `${a.percentage}%`, background: '#D4AF37' }}
                        />
                      </div>
                      <span className="report-alloc-pct">
                        {a.percentage}% · {formatINR(a.value)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {inv.holdings?.length > 0 && (
              <div className="report-holdings-list">
                <div className="report-sub-label">ACTIVE HOLDINGS & SIPS</div>
                {inv.holdings.map((h: any) => {
                  const hGain = h.returns >= 0;
                  return (
                    <div key={h.id} className="report-holding-row">
                      <div>
                        <div className="report-holding-name">{h.name}</div>
                        <div className="report-holding-type">
                          {String(h.type).replace('_', ' ')}
                          {h.symbol ? ` · ${h.symbol}` : ''}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ color: '#F5F5F5', fontWeight: 600, fontSize: '0.88rem' }}>
                          {formatINR(h.currentValue)}
                        </div>
                        <div style={{ color: hGain ? '#63B58A' : '#E06C6C', fontSize: '0.75rem' }}>
                          {hGain ? '+' : ''}
                          {h.returnPercentage}%
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
