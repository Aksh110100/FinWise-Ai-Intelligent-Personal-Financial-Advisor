import { apiClient } from './client';

export interface IncomeRecord {
  id: string;
  amount: number | string;
  source: string;
  description?: string | null;
  notes?: string | null;
  date: string;
  accountId?: string | null;
  Category?: { id: string; name: string } | null;
}

export const incomeApi = {
  getIncomes: async (params?: { search?: string; source?: string; page?: number; limit?: number }) => {
    const { data } = await apiClient.get('/incomes', { params });
    return data as { success: boolean; items: IncomeRecord[]; pagination: any };
  },
  getSummary: async () => {
    const { data } = await apiClient.get('/incomes/summary');
    return data;
  },
  createIncome: async (payload: {
    amount: number;
    source: string;
    date: string;
    description?: string;
    notes?: string;
    accountId?: string;
  }) => {
    const { data } = await apiClient.post('/incomes', payload);
    return data.income as IncomeRecord;
  },
  updateIncome: async (id: string, payload: {
    amount?: number;
    source?: string;
    date?: string;
    description?: string;
    notes?: string;
  }) => {
    const { data } = await apiClient.patch(`/incomes/${id}`, payload);
    return data.income as IncomeRecord;
  },
  deleteIncome: async (id: string) => {
    const { data } = await apiClient.delete(`/incomes/${id}`);
    return data;
  },
};
