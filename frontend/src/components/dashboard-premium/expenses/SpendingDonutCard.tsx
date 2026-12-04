import React from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';

export interface BreakdownSlice {
  name: string;
  amount: number;
  percentage: number;
  count: number;
}

interface SpendingDonutCardProps {
  slices: BreakdownSlice[];
  emptyMessage: string;
  centerLabel?: string;
}

const LUXURY_PALETTE = [
  '#D4AF37', // Royal Gold
  '#E3B873', // Warm Champagne
  '#9E7B42', // Muted Bronze
  '#EFE6D5', // Warm Ivory
  '#7B8494', // Slate Silver
  '#525A68', // Charcoal Slate
  '#B8965E', // Antique Brass
  '#C4C9D4', // Soft Mist
];

const DonutTooltip = ({ active, payload }: any) => {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload as BreakdownSlice | undefined;
  if (!item) return null;

  return (
    <div
      style={{
        background: 'rgba(12, 14, 18, 0.96)',
        border: '1px solid rgba(212, 175, 55, 0.3)',
        borderRadius: '10px',
        padding: '10px 14px',
        boxShadow: '0 12px 28px rgba(0, 0, 0, 0.6)',
      }}
    >
      <div style={{ color: '#F5F5F5', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px' }}>
        {item.name}
      </div>
      <div style={{ color: '#D4AF37', fontFamily: 'var(--font-primary)', fontSize: '1.05rem', fontWeight: 600 }}>
        ₹{Number(item.amount).toLocaleString('en-IN')}
      </div>
      <div style={{ color: '#8A8A8A', fontSize: '0.75rem', marginTop: '2px' }}>
        {item.percentage.toFixed(1)}% · {item.count} {item.count === 1 ? 'expense' : 'expenses'}
      </div>
    </div>
  );
};

export const SpendingDonutCard: React.FC<SpendingDonutCardProps> = ({
  slices,
  emptyMessage,
  centerLabel = 'TOTAL',
}) => {
  const totalAmount = slices.reduce((sum, s) => sum + s.amount, 0);

  if (slices.length === 0 || totalAmount === 0) {
    return (
      <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--text-secondary)', opacity: 0.7 }}>
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="expense-donut-layout">
      <div className="expense-donut-chart-wrap">
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie
              data={slices}
              dataKey="amount"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={62}
              outerRadius={90}
              paddingAngle={slices.length > 1 ? 3 : 0}
              stroke="none"
              isAnimationActive={true}
              animationDuration={500}
            >
              {slices.map((entry, idx) => (
                <Cell
                  key={entry.name}
                  fill={LUXURY_PALETTE[idx % LUXURY_PALETTE.length]}
                />
              ))}
            </Pie>
            <Tooltip content={<DonutTooltip />} />
          </PieChart>
        </ResponsiveContainer>

        <div className="expense-donut-center">
          <span className="expense-donut-center-label">{centerLabel}</span>
          <span className="expense-donut-center-value">
            ₹{Math.round(totalAmount).toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      <div className="expense-donut-legend">
        {slices.map((slice, idx) => (
          <div key={slice.name} className="expense-donut-legend-row">
            <div className="expense-donut-legend-left">
              <span
                className="expense-donut-swatch"
                style={{ backgroundColor: LUXURY_PALETTE[idx % LUXURY_PALETTE.length] }}
              />
              <span className="expense-donut-name">{slice.name}</span>
            </div>
            <div className="expense-donut-legend-right">
              <span className="expense-donut-amt">₹{Math.round(slice.amount).toLocaleString('en-IN')}</span>
              <span className="expense-donut-pct">{slice.percentage.toFixed(1)}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
