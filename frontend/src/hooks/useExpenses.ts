import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../api/client';
import { useDashboard, ExpenseMutationPayload } from '../context/DashboardContext';

function mapPaymentMethodFilter(method?: string): string | undefined {
  if (!method || method === 'All') return undefined;
  if (method === 'Bank Transfer') return 'BANK_TRANSFER';
  if (method === 'Card') return 'CREDIT_CARD';
  return method.toUpperCase().replace(/\s+/g, '_');
}

function getExpenseQueryRange(dateRange?: string): { from?: string; to?: string } {
  const now = new Date();
  const endOfCurrentMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0, 0));
  const start = new Date(now);

  switch ((dateRange || 'THIS_MONTH').toUpperCase()) {
    case 'ALL':
      return {};
    case 'THIS_MONTH':
    case 'THIS MONTH': {
      const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
      return { from: monthStart.toISOString(), to: endOfCurrentMonth.toISOString() };
    }
    case '7D':
      start.setDate(now.getDate() - 7);
      start.setUTCHours(0, 0, 0, 0);
      return { from: start.toISOString(), to: endOfCurrentMonth.toISOString() };
    case '1M':
      start.setMonth(now.getMonth() - 1);
      start.setUTCHours(0, 0, 0, 0);
      return { from: start.toISOString(), to: endOfCurrentMonth.toISOString() };
    case '3M':
      start.setMonth(now.getMonth() - 3);
      start.setUTCHours(0, 0, 0, 0);
      return { from: start.toISOString(), to: endOfCurrentMonth.toISOString() };
    case '6M':
      start.setMonth(now.getMonth() - 6);
      start.setUTCHours(0, 0, 0, 0);
      return { from: start.toISOString(), to: endOfCurrentMonth.toISOString() };
    case '1Y':
      start.setFullYear(now.getFullYear() - 1);
      start.setUTCHours(0, 0, 0, 0);
      return { from: start.toISOString(), to: endOfCurrentMonth.toISOString() };
    default: {
      const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
      return { from: monthStart.toISOString(), to: endOfCurrentMonth.toISOString() };
    }
  }
}

export const useExpenses = (filters: any) => {
  const {
    expenseRevision,
    addExpense: contextAddExpense,
    updateExpense: contextUpdateExpense,
    deleteExpense: contextDeleteExpense,
  } = useDashboard();

  const [expenses, setExpenses] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchExpenses = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const listParams = new URLSearchParams();
      listParams.append('limit', '500');
      if (filters.search) listParams.append('search', filters.search);
      if (filters.category && filters.category !== 'All categories') {
        listParams.append('categoryName', filters.category);
      }
      const mappedMethod = mapPaymentMethodFilter(filters.paymentMethod);
      if (mappedMethod) listParams.append('paymentMethod', mappedMethod);

      const { from, to } = getExpenseQueryRange(filters.dateRange);
      if (from) listParams.append('from', from);
      if (to) listParams.append('to', to);

      const summaryParams = new URLSearchParams();
      if (from) summaryParams.append('from', from);
      if (to) summaryParams.append('to', to);

      const [listRes, summaryRes] = await Promise.all([
        apiClient.get(`/expenses?${listParams.toString()}`),
        apiClient.get(`/expenses/summary?${summaryParams.toString()}`),
      ]);

      const listData = listRes.data;
      const summaryData = summaryRes.data;

      if (listData.success) setExpenses(listData.items || []);
      if (summaryData.success) setSummary(summaryData);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch expenses');
    } finally {
      setLoading(false);
    }
  }, [filters.search, filters.category, filters.paymentMethod, filters.dateRange]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses, expenseRevision]);

  useEffect(() => {
    const handleSync = () => {
      fetchExpenses();
    };
    window.addEventListener('expenseAdded', handleSync);
    window.addEventListener('expenseUpdated', handleSync);
    window.addEventListener('expenseDeleted', handleSync);
    return () => {
      window.removeEventListener('expenseAdded', handleSync);
      window.removeEventListener('expenseUpdated', handleSync);
      window.removeEventListener('expenseDeleted', handleSync);
    };
  }, [fetchExpenses]);

  const addExpense = useCallback(async (data: ExpenseMutationPayload) => {
    try {
      const ok = await contextAddExpense(data);
      if (ok) await fetchExpenses();
      return ok;
    } catch (err: any) {
      throw new Error(err.message || 'Failed to add expense');
    }
  }, [contextAddExpense, fetchExpenses]);

  const updateExpense = useCallback(async (id: string, data: ExpenseMutationPayload) => {
    try {
      const ok = await contextUpdateExpense(id, data);
      if (ok) await fetchExpenses();
      return ok;
    } catch (err: any) {
      throw new Error(err.message || 'Failed to update expense');
    }
  }, [contextUpdateExpense, fetchExpenses]);

  const deleteExpense = useCallback(async (id: string) => {
    const ok = await contextDeleteExpense(id);
    if (ok) await fetchExpenses();
    return ok;
  }, [contextDeleteExpense, fetchExpenses]);

  return { expenses, summary, loading, error, addExpense, updateExpense, deleteExpense, refresh: fetchExpenses };
};
