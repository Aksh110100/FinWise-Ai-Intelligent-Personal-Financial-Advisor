import { apiClient } from './client';

export interface Investment {
  id: string;
  name: string;
  symbol?: string;
  type: string;
  investedAmount: number;
  currentValue?: number;
  quantity?: number;
  purchasePrice?: number;
  currentPrice?: number;
  purchaseDate?: string;
  notes?: string;
}

export interface InvestmentPlan {
  id: string;
  name: string;
  assetType: string;
  plannedAmount: number;
  targetDate?: string;
  contributionFreq?: string;
  notes?: string;
  status: string;
}

export interface MutualFundRecommendation {
  rank: number;
  scheme_code: string;
  scheme_name: string;
  broad_category: string;
  fund_risk_level: string;
  latest_nav: number;
  return_1y: number;
  return_3y: number;
  volatility: number;
  suitability_score: number;
  recommendation_reason: string;
}

export interface ETFRecommendation {
  rank: number;
  ticker: string;
  etf_name: string;
  category: string;
  risk_level: string;
  latest_price: number;
  return_1y: number;
  volatility: number;
  sharpe_ratio: number;
  suitability_score: number;
  recommendation_reason: string;
}

export interface MediclaimRecommendation {
  rank: number;
  insurance_company: string;
  plan_name: string;
  recommendation: string;
  recommendation_score: number;
  confidence_percent: number;
  is_affordable: boolean;
  is_coverage_sufficient: boolean;
  budget: number;
  min_premium: number;
  max_premium: number;
  estimated_premium_range: string;
  min_coverage: number;
  max_coverage: number;
  network_hospitals: number;
  age_eligible: boolean;
}

export const investmentApi = {
  getSummary: async () => {
    const { data } = await apiClient.get('/investments/summary');
    return data.data;
  },
  getAllocation: async () => {
    const { data } = await apiClient.get('/investments/allocation');
    return data.data;
  },
  getPerformance: async (range: string) => {
    const { data } = await apiClient.get(`/investments/performance?range=${range}`);
    return data.data;
  },
  getReview: async () => {
    const { data } = await apiClient.get('/investments/review');
    return data.data;
  },
  getInvestments: async () => {
    const { data } = await apiClient.get('/investments');
    return data.data;
  },
  createInvestment: async (payload: Partial<Investment>) => {
    const { data } = await apiClient.post('/investments', payload);
    return data.data;
  },
  updateInvestment: async (id: string, payload: Partial<Investment>) => {
    const { data } = await apiClient.patch(`/investments/${id}`, payload);
    return data.data;
  },
  deleteInvestment: async (id: string) => {
    const { data } = await apiClient.delete(`/investments/${id}`);
    return data;
  },
  getPlans: async () => {
    const { data } = await apiClient.get('/investments/plans');
    return data.data;
  },
  createPlan: async (payload: Partial<InvestmentPlan>) => {
    const { data } = await apiClient.post('/investments/plans', payload);
    return data.data;
  },
  updatePlan: async (id: string, payload: Partial<InvestmentPlan>) => {
    const { data } = await apiClient.patch(`/investments/plans/${id}`, payload);
    return data.data;
  },
  deletePlan: async (id: string) => {
    const { data } = await apiClient.delete(`/investments/plans/${id}`);
    return data;
  },

  // ── ML Model Recommendation Endpoints ─────────────────────────────────────
  recommendMutualFunds: async (payload: {
    amount: number;
    duration_years: number;
    risk_preference: string;
    investment_type: string;
    top_n?: number;
  }): Promise<MutualFundRecommendation[]> => {
    const { data } = await apiClient.post('/investments/recommendations/mutual-funds', payload);
    return data.data;
  },

  recommendETFs: async (payload: {
    amount: number;
    horizon_years: number;
    risk_tolerance: string;
    asset_preference: string;
    investment_goal: string;
    top_n?: number;
  }): Promise<ETFRecommendation[]> => {
    const { data } = await apiClient.post('/investments/recommendations/etfs', payload);
    return data.data;
  },

  recommendMediclaim: async (payload: {
    age: number;
    income: number;
    family_size: number;
    required_coverage: number;
    budget: number;
    top_n?: number;
  }): Promise<MediclaimRecommendation[]> => {
    const { data } = await apiClient.post('/investments/recommendations/mediclaim', payload);
    return data.data;
  },
};
