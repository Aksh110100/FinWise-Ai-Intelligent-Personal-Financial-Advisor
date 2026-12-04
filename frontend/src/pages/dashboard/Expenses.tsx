import React, { useState, useEffect } from 'react';
import '../../styles/expenses.css';

// Components
import { ExpensesSummary } from '../../components/dashboard-premium/expenses/ExpensesSummary';
import { ExpenseFilters, FilterState } from '../../components/dashboard-premium/expenses/ExpenseFilters';
import { ExpenseGraph } from '../../components/dashboard-premium/expenses/ExpenseGraph';
import { CategoryAnalysis } from '../../components/dashboard-premium/expenses/CategoryAnalysis';
import { SpendingDonutCard, BreakdownSlice } from '../../components/dashboard-premium/expenses/SpendingDonutCard';
import { TransactionList } from '../../components/dashboard-premium/expenses/TransactionList';
import { AIExpenseAnalysis } from '../../components/dashboard-premium/expenses/AIExpenseAnalysis';
import { TransactionDetailPanel } from '../../components/dashboard-premium/expenses/TransactionDetailPanel';
import { QuickActionPanel, ActionType } from '../../components/dashboard-premium/QuickActionPanel';

import { Plus } from 'lucide-react';
import { Transaction } from '../../data/mockTransactions';
import { useExpenses } from '../../hooks/useExpenses';

function formatPaymentLabel(method?: string | null): string {
  if (!method) return 'Other';
  const upper = method.toUpperCase();
  if (upper === 'UPI') return 'UPI';
  if (upper === 'CASH') return 'Cash';
  if (upper === 'CREDIT_CARD') return 'Credit Card';
  if (upper === 'DEBIT_CARD') return 'Debit Card';
  if (upper === 'BANK_TRANSFER') return 'Net Banking';
  if (upper === 'WALLET') return 'Wallet';
  return 'Other';
}

function buildBreakdownSlices(
  txs: Transaction[],
  getKey: (tx: Transaction) => string
): BreakdownSlice[] {
  const total = txs.reduce((sum, tx) => sum + tx.amount, 0);
  const map = new Map<string, { amount: number; count: number }>();

  txs.forEach((tx) => {
    const key = getKey(tx) || 'Other';
    const curr = map.get(key) || { amount: 0, count: 0 };
    curr.amount += tx.amount;
    curr.count += 1;
    map.set(key, curr);
  });

  return Array.from(map.entries())
    .map(([name, val]) => ({
      name,
      amount: val.amount,
      count: val.count,
      percentage: total > 0 ? (val.amount / total) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

const Expenses: React.FC = () => {
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    category: 'All categories',
    paymentMethod: 'All',
    dateRange: 'THIS_MONTH'
  });

  const { expenses, summary, loading, error, addExpense, updateExpense, deleteExpense } = useExpenses(filters);

  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [activeAction, setActiveAction] = useState<ActionType>(null);
  
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleClearFilters = () => {
    setFilters({ search: '', category: 'All categories', paymentMethod: 'All', dateRange: 'THIS_MONTH' });
  };

  const handleAddExpenseSuccess = async (data: any, actionType: ActionType) => {
    if (actionType === 'expense') {
      if (editingTx?.id) {
        await updateExpense(editingTx.id, data);
        setEditingTx(null);
      } else {
        await addExpense(data);
      }
    }
  };

  // Convert backend data to the shape expected by existing components
  const mappedTransactions = expenses.map(e => ({
    id: e.id,
    merchant: e.merchant || e.Category?.name || 'Unknown',
    category: e.Category?.name || 'Uncategorized',
    date: e.date,
    paymentMethod: e.paymentMethod,
    amount: parseFloat(e.amount),
    type: 'expense' as const,
    note: e.description || e.notes || ''
  }));

  const hasSubFilter = Boolean(filters.search || filters.category !== 'All categories' || filters.paymentMethod !== 'All');
  const filteredTotal = mappedTransactions.reduce((sum, tx) => sum + tx.amount, 0);
  const displayTotal = hasSubFilter ? filteredTotal : (summary?.totalSpending ?? filteredTotal);

  const mappedDashboardData = {
    overview: {
      monthlyExpenses: `₹${Number(displayTotal).toLocaleString('en-IN')}`,
      dailyAverage: hasSubFilter
        ? filteredTotal / (new Date().getDate() || 1)
        : (summary?.dailyAverage ?? 0),
      transactionCount: hasSubFilter
        ? mappedTransactions.length
        : (summary?.transactionCount ?? mappedTransactions.length),
      largestCategory: hasSubFilter ? null : summary?.largestCategory,
    },
    spending: (summary?.categoryBreakdown || []).map((cat: any) => ({
      category: cat.name,
      amount: `₹${cat.amount.toLocaleString('en-IN')}`
    })),
    insights: []
  };

  // Convert spending to proportional data
  const categorySlices = buildBreakdownSlices(mappedTransactions, (tx) => tx.category || 'Uncategorized');
  const paymentSlices = buildBreakdownSlices(mappedTransactions, (tx) => formatPaymentLabel(tx.paymentMethod));

  const categoryData = categorySlices.map((cat) => ({
    category: cat.name,
    amount: `₹${Math.round(cat.amount).toLocaleString('en-IN')}`,
    percentage: Math.round(cat.percentage),
  }));

  if (loading && expenses.length === 0 && !summary) {
    return (
      <div className="expenses-page-container" style={{ padding: '40px', textAlign: 'center' }}>
        <div className="qa-ambient-glow" style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', opacity: 0.5 }}></div>
        <p style={{ color: 'var(--text-secondary)' }}>Loading expenses...</p>
      </div>
    );
  }

  if (error && expenses.length === 0) {
    return (
      <div className="expenses-page-container" style={{ padding: '40px', textAlign: 'center' }}>
        <p style={{ color: 'var(--text-negative)' }}>{error}</p>
        <button className="qa-btn-primary" onClick={() => window.location.reload()} style={{ marginTop: '20px' }}>
          RETRY
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="expenses-page-container anim-stagger-1">
      
      <div className="expenses-header">
        <div className="expenses-title-group">
          <h1>EXPENSES</h1>
          <p>Track where your money goes.</p>
        </div>
        <button className="premium-btn primary" onClick={() => { setEditingTx(null); setActiveAction('expense'); }}>
          <Plus size={16} />
          <span>ADD EXPENSE</span>
        </button>
      </div>

      <div className="anim-stagger-2">
        <ExpensesSummary data={mappedDashboardData} transactions={mappedTransactions} />
      </div>

      <div className="anim-stagger-3" style={{ position: 'relative', zIndex: 10 }}>
        <ExpenseFilters 
          filters={filters} 
          onFilterChange={setFilters} 
          onClearFilters={handleClearFilters} 
        />
      </div>

      <div className="expenses-main-grid anim-stagger-4">
        {/* Graph Section */}
        <div className="expenses-panel" style={{ gridColumn: '1 / -1' }}>
          <div className="panel-header">SPENDING OVERVIEW</div>
          <ExpenseGraph filters={filters} transactions={mappedTransactions} />
        </div>

        {/* Category Breakdown Donut */}
        <div className="expenses-panel">
          <div className="panel-header">SPENDING BY CATEGORY</div>
          <SpendingDonutCard
            slices={categorySlices}
            emptyMessage="No category spending for this filter"
            centerLabel="CATEGORIES"
          />
        </div>

        {/* Payment Method Breakdown Donut */}
        <div className="expenses-panel">
          <div className="panel-header">SPENDING BY PAYMENT METHOD</div>
          <SpendingDonutCard
            slices={paymentSlices}
            emptyMessage="No payment method data for this filter"
            centerLabel="PAYMENTS"
          />
        </div>

        {/* Category Analysis */}
        <div className="expenses-panel">
          <div className="panel-header">WHERE YOUR MONEY GOES</div>
          {categoryData.length > 0 ? (
            <CategoryAnalysis data={categoryData} />
          ) : (
            <div style={{ padding: '2rem', textAlign: 'center', opacity: 0.6 }}>No categories for this period</div>
          )}
        </div>

        {/* AI Analysis */}
        <div className="expenses-panel">
          <div className="panel-header">FINWISE AI ANALYSIS</div>
          <AIExpenseAnalysis filters={filters} />
        </div>
      </div>

      <div className="anim-stagger-4" style={{ animationDelay: '0.5s' }}>
        <TransactionList 
          transactions={mappedTransactions} 
          filters={filters} 
          onTransactionClick={setSelectedTx} 
        />
      </div>
      </div>

      <TransactionDetailPanel 
        transaction={selectedTx} 
        onClose={() => setSelectedTx(null)} 
        onEdit={(tx) => {
          setSelectedTx(null);
          setEditingTx(tx);
          setActiveAction('expense');
        }}
        onDelete={async (id) => {
          await deleteExpense(id);
          setSelectedTx(null);
        }}
      />

      <QuickActionPanel 
        isOpen={activeAction !== null} 
        activeAction={activeAction} 
        initialExpense={editingTx}
        onClose={() => { setActiveAction(null); setEditingTx(null); }} 
        onSuccess={handleAddExpenseSuccess} 
      />
    </>
  );
};

export default Expenses;
