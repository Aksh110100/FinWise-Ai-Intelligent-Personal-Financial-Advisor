import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

interface BudgetAnalyticsPoint {
  label: string;
  month?: number;
  year?: number | string;
  budget: number;
  actual: number;
}

interface BudgetGraphProps {
  analytics?: BudgetAnalyticsPoint[];
}

function formatINR(value: number): string {
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

function formatAxisINR(value: number): string {
  if (value === 0) return '₹0';
  if (value >= 100000) return `₹${(value / 100000).toFixed(value % 100000 === 0 ? 0 : 1)}L`;
  if (value >= 1000) return `₹${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}K`;
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

const BudgetChartTooltip = ({ active, payload }: any) => {
  if (!active || !payload || !payload.length) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  const budget = Number(point.budget || 0);
  const actual = Number(point.actual || 0);
  const diff = budget - actual;
  const isOver = actual > budget && budget > 0;
  const utilization = budget > 0 ? Math.round((actual / budget) * 100) : 0;

  return (
    <div
      style={{
        background: 'rgba(12, 14, 18, 0.96)',
        border: `1px solid ${isOver ? 'rgba(239, 68, 68, 0.4)' : 'rgba(212, 175, 55, 0.35)'}`,
        borderRadius: '10px',
        padding: '14px 16px',
        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.65)',
        minWidth: '200px',
      }}
    >
      <div
        style={{
          color: '#FFFFFF',
          fontSize: '0.85rem',
          fontWeight: 600,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          marginBottom: '10px',
          fontFamily: 'var(--font-primary)',
        }}
      >
        {point.monthLabel} {point.year}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
        <span style={{ color: '#8A8A8A', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '2px', background: 'rgba(255, 255, 255, 0.28)' }} />
          Budget
        </span>
        <span style={{ color: '#E5E7EB', fontSize: '0.88rem', fontWeight: 500 }}>{formatINR(budget)}</span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <span style={{ color: '#8A8A8A', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '2px', background: isOver ? '#E06C6C' : '#D4AF37' }} />
          Actual
        </span>
        <span style={{ color: isOver ? '#E06C6C' : '#D4AF37', fontSize: '0.88rem', fontWeight: 600 }}>
          {formatINR(actual)}
        </span>
      </div>

      <div style={{ height: '1px', background: 'rgba(255,255,255,0.08)', marginBottom: '8px' }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ color: '#8A8A8A', fontSize: '0.78rem' }}>
          {isOver ? 'Over Budget' : 'Under Budget'} {budget > 0 ? `(${utilization}%)` : ''}
        </span>
        <span style={{ color: isOver ? '#E06C6C' : '#4ADE80', fontSize: '0.88rem', fontWeight: 600 }}>
          {isOver ? '+' : ''}
          {formatINR(Math.abs(diff))}
        </span>
      </div>
    </div>
  );
};

export const BudgetGraph: React.FC<BudgetGraphProps> = ({ analytics }) => {
  const chartData = useMemo(() => {
    if (!analytics || analytics.length === 0) return [];

    // Trim leading empty months (e.g. JUL with ₹0/₹0 before Aug seed start)
    // so the chart doesn't start with an artificial zero baseline step.
    const firstActiveIdx = analytics.findIndex((d) => Number(d.budget) > 0 || Number(d.actual) > 0);
    const trimmed = firstActiveIdx >= 0 ? analytics.slice(firstActiveIdx) : analytics;

    return trimmed.map((d) => ({
      monthLabel: d.label,
      year: d.year ?? '',
      axisLabel: d.label,
      budget: Number(d.budget || 0),
      actual: Number(d.actual || 0),
    }));
  }, [analytics]);

  const hasData = chartData.some((d) => d.budget > 0 || d.actual > 0);

  return (
    <div className="budget-glass-panel">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <div>
          <h3
            style={{
              fontFamily: 'var(--font-secondary)',
              fontSize: '0.85rem',
              letterSpacing: '0.1em',
              color: 'var(--text-secondary)',
              margin: 0,
            }}
          >
            BUDGET VS ACTUAL
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Monthly spending limits compared against total recorded expenses
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '3px',
                background: 'rgba(255, 255, 255, 0.24)',
                border: '1px solid rgba(255, 255, 255, 0.35)',
              }}
            />
            Budget Limit
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '3px',
                background: '#D4AF37',
              }}
            />
            Actual Spent
          </span>
        </div>
      </div>

      {!hasData ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '240px' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No historical budget data available.</p>
        </div>
      ) : (
        <div style={{ width: '100%', height: '250px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
              barGap={6}
              barCategoryGap="24%"
            >
              <CartesianGrid stroke="rgba(255, 255, 255, 0.06)" strokeDasharray="3 4" vertical={false} />
              <XAxis
                dataKey="axisLabel"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#8A8A8A', fontSize: 12, fontWeight: 500 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                width={62}
                tickFormatter={formatAxisINR}
                tick={{ fill: '#8A8A8A', fontSize: 11 }}
              />
              <Tooltip
                cursor={{ fill: 'rgba(255, 255, 255, 0.03)' }}
                content={<BudgetChartTooltip />}
              />
              <Bar
                dataKey="budget"
                name="Budget"
                fill="rgba(255, 255, 255, 0.18)"
                stroke="rgba(255, 255, 255, 0.32)"
                strokeWidth={1}
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
              />
              <Bar
                dataKey="actual"
                name="Actual"
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
              >
                {chartData.map((entry, idx) => {
                  const isOver = entry.budget > 0 && entry.actual > entry.budget;
                  return (
                    <Cell
                      key={`actual-bar-${idx}`}
                      fill={isOver ? '#E06C6C' : '#D4AF37'}
                      fillOpacity={0.92}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
