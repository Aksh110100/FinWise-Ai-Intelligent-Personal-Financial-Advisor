import React, { useState, useEffect, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { apiClient } from '../../../api/client';
import { useDashboard } from '../../../context/DashboardContext';
import { Transaction } from '../../../data/mockTransactions';

interface ExpenseGraphProps {
  filters: any;
  transactions?: Transaction[];
}

function mapPaymentMethodParam(method?: string): string | undefined {
  if (!method || method === 'All') return undefined;
  if (method === 'Bank Transfer') return 'BANK_TRANSFER';
  if (method === 'Card') return 'CREDIT_CARD';
  return method.toUpperCase().replace(/\s+/g, '_');
}

function formatAxisDate(dateStr: string, range: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (isNaN(d.getTime())) return dateStr;
  const upper = (range || 'THIS_MONTH').toUpperCase();
  if (upper === '6M' || upper === '1Y' || upper === 'ALL') {
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  }
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function formatYAxisINR(value: number): string {
  if (value === 0) return '₹0';
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

const SpendingTooltip = ({ active, payload }: any) => {
  if (!active || !payload || !payload.length) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  const formattedDate = new Date(`${point.date}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

  return (
    <div
      style={{
        background: 'rgba(12, 14, 18, 0.96)',
        border: '1px solid rgba(212, 175, 55, 0.3)',
        borderRadius: '10px',
        padding: '12px 16px',
        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.6)',
        minWidth: '175px',
      }}
    >
      <div
        style={{
          color: '#8A8A8A',
          fontSize: '0.75rem',
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          marginBottom: '6px',
        }}
      >
        {formattedDate}
      </div>
      <div style={{ marginBottom: point.expenses?.length ? '10px' : 0 }}>
        <div style={{ color: '#8A8A8A', fontSize: '0.75rem' }}>Total spent</div>
        <div
          style={{
            fontFamily: 'var(--font-primary)',
            fontSize: '1.2rem',
            fontWeight: 600,
            color: '#D4AF37',
          }}
        >
          ₹{Number(point.total || 0).toLocaleString('en-IN')}
        </div>
      </div>

      {point.expenses && point.expenses.length > 0 && (
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {point.expenses.slice(0, 5).map((exp: any, idx: number) => (
            <div key={exp.id || idx} style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', fontSize: '0.8rem' }}>
              <span style={{ color: '#A8A8A8' }}>{exp.category || exp.description}</span>
              <span style={{ color: '#F5F5F5', fontWeight: 500 }}>₹{Number(exp.amount).toLocaleString('en-IN')}</span>
            </div>
          ))}
          {point.expenses.length > 5 && (
            <div style={{ fontSize: '0.72rem', color: '#8A8A8A' }}>+{point.expenses.length - 5} more</div>
          )}
        </div>
      )}
    </div>
  );
};

export const ExpenseGraph: React.FC<ExpenseGraphProps> = ({ filters, transactions }) => {
  const { expenseRevision } = useDashboard();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pointsData, setPointsData] = useState<any[]>([]);

  useEffect(() => {
    let isMounted = true;

    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        setError(null);

        const queryParams = new URLSearchParams();
        queryParams.append('range', filters.dateRange || 'THIS_MONTH');
        if (filters.category && filters.category !== 'All categories') {
          queryParams.append('categoryName', filters.category);
        }
        const mappedPayment = mapPaymentMethodParam(filters.paymentMethod);
        if (mappedPayment) {
          queryParams.append('paymentMethod', mappedPayment);
        }

        const res = await apiClient.get(`/expenses/analytics/spending-overview?${queryParams.toString()}`);
        const json = res.data;

        if (isMounted) {
          if (json.success) {
            setPointsData(json.points || []);
          } else {
            setError(json.message || 'Failed to fetch graph data');
          }
        }
      } catch {
        if (isMounted) setError('Network error');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchAnalytics();

    const handleRefresh = () => {
      fetchAnalytics();
    };

    window.addEventListener('expenseAdded', handleRefresh);
    window.addEventListener('expenseDeleted', handleRefresh);
    window.addEventListener('expenseUpdated', handleRefresh);

    return () => {
      isMounted = false;
      window.removeEventListener('expenseAdded', handleRefresh);
      window.removeEventListener('expenseDeleted', handleRefresh);
      window.removeEventListener('expenseUpdated', handleRefresh);
    };
  }, [filters.dateRange, filters.category, filters.paymentMethod, expenseRevision]);

  // If search text is active, overlay filtered transactions onto the same date timeline
  const chartData = useMemo(() => {
    const searchQuery = (filters.search || '').trim().toLowerCase();
    if (!searchQuery || !transactions) {
      return pointsData;
    }

    const byDate = new Map<string, { total: number; expenses: any[] }>();
    transactions.forEach((tx) => {
      const matches =
        tx.merchant.toLowerCase().includes(searchQuery) ||
        tx.category.toLowerCase().includes(searchQuery) ||
        (tx.note || '').toLowerCase().includes(searchQuery);
      if (!matches) return;
      const dStr = new Date(tx.date).toISOString().split('T')[0];
      const bucket = byDate.get(dStr) || { total: 0, expenses: [] };
      bucket.total += tx.amount;
      bucket.expenses.push({
        id: tx.id,
        description: tx.merchant,
        category: tx.category,
        amount: tx.amount,
      });
      byDate.set(dStr, bucket);
    });

    return pointsData.map((pt) => {
      const matched = byDate.get(pt.date);
      return matched
        ? { date: pt.date, total: matched.total, expenses: matched.expenses }
        : { date: pt.date, total: 0, expenses: [] };
    });
  }, [pointsData, filters.search, transactions]);

  if (error) {
    return (
      <div style={{ width: '100%', height: '270px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: 'var(--text-negative)', opacity: 0.8 }}>Unable to load spending data</p>
      </div>
    );
  }

  if (loading && chartData.length === 0) {
    return (
      <div style={{ width: '100%', height: '270px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: 'var(--text-secondary)', opacity: 0.6 }}>Loading...</p>
      </div>
    );
  }

  if (chartData.length === 0) {
    return (
      <div style={{ width: '100%', height: '270px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: 'var(--text-secondary)', opacity: 0.6 }}>No expense data available yet.</p>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: '280px', marginTop: '8px' }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 12, right: 16, left: 8, bottom: 4 }}>
          <defs>
            <linearGradient id="spendingGoldGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D4AF37" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#D4AF37" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(255, 255, 255, 0.06)" strokeDasharray="4 4" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={(val) => formatAxisDate(val, filters.dateRange)}
            stroke="rgba(255, 255, 255, 0.12)"
            tick={{ fill: '#8A8A8A', fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: 'rgba(255, 255, 255, 0.1)' }}
            minTickGap={28}
          />
          <YAxis
            tickFormatter={formatYAxisINR}
            stroke="rgba(255, 255, 255, 0.12)"
            tick={{ fill: '#8A8A8A', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={68}
            allowDecimals={false}
          />
          <Tooltip
            content={<SpendingTooltip />}
            cursor={{ stroke: 'rgba(212, 175, 55, 0.45)', strokeWidth: 1, strokeDasharray: '4 4' }}
          />
          <Area
            type="monotone"
            dataKey="total"
            stroke="#E3B873"
            strokeWidth={2.5}
            fill="url(#spendingGoldGradient)"
            activeDot={{ r: 5, fill: '#0F1115', stroke: '#D4AF37', strokeWidth: 2 }}
            dot={(props: any) => {
              if (!props.payload || props.payload.total <= 0) return <g key={props.key} />;
              return (
                <circle
                  key={props.key}
                  cx={props.cx}
                  cy={props.cy}
                  r={3.5}
                  fill="#D4AF37"
                  stroke="#0F1115"
                  strokeWidth={1.5}
                />
              );
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
