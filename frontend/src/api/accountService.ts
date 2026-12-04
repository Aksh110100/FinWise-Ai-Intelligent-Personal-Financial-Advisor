import { apiClient } from './client';

export type AccountType = 'BANK' | 'CASH' | 'CREDIT_CARD' | 'DEBIT_CARD' | 'WALLET' | 'OTHER';

export interface FinancialAccount {
  id: string;
  name: string;
  type: AccountType;
  institutionName?: string | null;
  accountNumberMasked?: string | null;
  balance: number | string;
  currency: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const accountApi = {
  getAccounts: async (params?: { search?: string; type?: string; isActive?: string }) => {
    const { data } = await apiClient.get('/accounts', { params });
    return data as { success: boolean; items: FinancialAccount[]; totalBalance: number };
  },
  createAccount: async (payload: {
    name: string;
    type: AccountType;
    institutionName?: string;
    accountNumberMasked?: string;
    balance: number;
    isActive?: boolean;
  }) => {
    const { data } = await apiClient.post('/accounts', payload);
    return data.account as FinancialAccount;
  },
  updateAccount: async (id: string, payload: Partial<FinancialAccount>) => {
    const { data } = await apiClient.patch(`/accounts/${id}`, payload);
    return data.account as FinancialAccount;
  },
  deleteAccount: async (id: string) => {
    const { data } = await apiClient.delete(`/accounts/${id}`);
    return data;
  },
};
