import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useReportContext } from '../../contexts/ReportContext';

function formatINR(value: number): string {
  const num = Math.round(Number(value || 0));
  const sign = num < 0 ? '-' : '';
  return `${sign}₹${Math.abs(num).toLocaleString('en-IN')}`;
}

function formatAxisINR(value: number): string {
  if (value === 0) return '₹0';
  if (Math.abs(value) >= 100000) {
    return `₹${(value / 100000).toFixed(value % 100000 === 0 ? 0 : 1)}L`;
  }
  if (Math.abs(value) >= 1000) {
    return `₹${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}K`;
  }
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

const CashFlowTooltip = ({ active, payload }: any) => {
  if (!active || !payload || !payload.length) return null;
  const pt = payload[0]?.payload;
  if (!pt) return null;

  const inc = Number(pt.in || 0);
  const out = Number(pt.out || 0);
  const surplus = inc - out;
  const isSurplus = surplus >= 0;

  return (
    <div
      style={{
        background: 'rgba(12, 14, 18, 0.96)',
        border: '1px solid rgba(212, 175, 55, 0.35)',
        borderRadius: '10px',
        padding: '14px 16px',
        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.65)',
        minWidth: '205px',
      }}
    >
      <div
        style={{
          color: '#FFFFFF',
          fontSize: '0.85rem',
          fontWeight: 600,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          marginBottom: '10px',
          fontFamily: 'var(--font-primary)',
        }}
      >
        {pt.label}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
        <span style={{ color: '#8A8A8A', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '2px', background: '#63B58A' }} />
          Income
        </span>
        <span style={{ color: '#63B58A', fontSize: '0.88rem', fontWeight: 600 }}>{formatINR(inc)}</span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
        <span style={{ color: '#8A8A8A', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '2px', background: '#D4AF37' }} />
          Expenses
        </span>
        <span style={{ color: '#D4AF37', fontSize: '0.88rem', fontWeight: 600 }}>{formatINR(out)}</span>
      </div>

      <div style={{ height: '1px', background: 'rgba(255,255,255,0.08)', marginBottom: '8px' }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ color: '#8A8A8A', fontSize: '0.78rem' }}>
          {isSurplus ? 'Net Surplus' : 'Net Deficit'}
        </span>
        <span style={{ color: isSurplus ? '#4ADE80' : '#E06C6C', fontSize: '0.88rem', fontWeight: 600 }}>
          {isSurplus ? '+' : ''}
          {formatINR(surplus)}
        </span>
      </div>
    </div>
  );
};

export const CashFlowChart: React.FC = () => {
  const { snapshot, loading } = useReportContext();
  const rawData: Array<{ label: string; in: number; out: number; surplus?: number }> =
    snapshot?.cashFlowSeries || [];

  if (loading || !snapshot) {
    return (
      <div
        className="report-card"
        style={{ height: '380px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8A8A8A' }}
      >
        Loading cash flow comparison...
      </div>
    );
  }

  return (
    <div className="report-card">
      <div className="report-card-header-flex">
        <div>
          <h3 className="report-section-title" style={{ marginBottom: '4px' }}>
            INCOME VS. EXPENSE CASH FLOW
          </h3>
          <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Period comparison of total inflows, spending outflows, and monthly net surplus
          </p>
        </div>

        <div className="cashflow-legend">
          <div className="legend-item">
            <span className="legend-dot" style={{ background: '#63B58A' }} /> Total Income
          </div>
          <div className="legend-item">
            <span className="legend-dot" style={{ background: '#D4AF37' }} /> Total Expenses
          </div>
        </div>
      </div>

      {rawData.length === 0 ? (
        <div style={{ padding: '3rem 0', textAlign: 'center', color: '#8A8A8A' }}>
          No financial activity recorded for this reporting period.
        </div>
      ) : (
        <>
          <div style={{ width: '100%', height: '270px', marginTop: '16px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rawData} margin={{ top: 10, right: 12, left: 0, bottom: 4 }} barGap={6} barCategoryGap="22%">
                <CartesianGrid stroke="rgba(255, 255, 255, 0.06)" strokeDasharray="3 4" vertical={false} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#8A8A8A', fontSize: 12, fontWeight: 500 }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={64}
                  tickFormatter={formatAxisINR}
                  tick={{ fill: '#8A8A8A', fontSize: 11 }}
                />
                <Tooltip cursor={{ fill: 'rgba(255, 255, 255, 0.03)' }} content={<CashFlowTooltip />} />
                <Bar dataKey="in" name="Income" fill="#63B58A" fillOpacity={0.9} radius={[6, 6, 0, 0]} maxBarSize={30} />
                <Bar dataKey="out" name="Expenses" fill="#D4AF37" fillOpacity={0.92} radius={[6, 6, 0, 0]} maxBarSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="report-surplus-strip">
            {rawData.map((item) => {
              const net = Number(item.surplus ?? item.in - item.out);
              const isSurplus = net >= 0;
              return (
                <div key={item.label} className={`report-surplus-chip ${isSurplus ? 'surplus' : 'deficit'}`}>
                  <span className="report-surplus-month">{item.label}</span>
                  <span className="report-surplus-value">
                    {isSurplus ? '+' : ''}
                    {formatINR(net)}
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
