import axios, { AxiosInstance } from 'axios';
import { env } from '../config/env';

export interface MutualFundRecParams {
  amount: number;
  duration_years: number;
  risk_preference: 'Low' | 'Medium' | 'High';
  investment_type: 'SIP' | 'Lump Sum';
  top_n?: number;
}

export interface ETFRecParams {
  amount: number;
  horizon_years: number;
  risk_tolerance: 'Low' | 'Medium' | 'High';
  asset_preference?: string;
  investment_goal?: string;
  top_n?: number;
}

export interface MediclaimRecParams {
  age: number;
  income: number;
  family_size: number;
  required_coverage: number;
  budget: number;
  top_n?: number;
}

export interface SavingsPredictionParams {
  income: number;
  age?: number;
  rent?: number;
  groceries?: number;
  insurance?: number;
  transport?: number;
  eating_out?: number;
  entertainment?: number;
  healthcare?: number;
  utilities?: number;
  education?: number;
  miscellaneous?: number;
  occupation?: string;
}

class MLService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: env.ML_SERVICE_URL || 'http://localhost:8000',
      timeout: 15000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  public async getHealth() {
    try {
      const response = await this.client.get('/health');
      return response.data;
    } catch (error: any) {
      console.error('[MLService] Health check failed:', error.message);
      return { status: 'offline', error: error.message };
    }
  }

  public async recommendMutualFunds(params: MutualFundRecParams) {
    try {
      const response = await this.client.post('/api/ml/recommend-mutual-funds', params);
      return response.data.data;
    } catch (error: any) {
      const detail = error.response?.data?.detail || error.message;
      console.error('[MLService] Mutual Fund recommendation error:', detail);
      throw new Error(`ML Mutual Fund service error: ${detail}`);
    }
  }

  public async recommendETFs(params: ETFRecParams) {
    try {
      const response = await this.client.post('/api/ml/recommend-etfs', params);
      return response.data.data;
    } catch (error: any) {
      const detail = error.response?.data?.detail || error.message;
      console.error('[MLService] ETF recommendation error:', detail);
      throw new Error(`ML ETF service error: ${detail}`);
    }
  }

  public async recommendMediclaim(params: MediclaimRecParams) {
    try {
      const response = await this.client.post('/api/ml/recommend-mediclaim', params);
      return response.data.data;
    } catch (error: any) {
      const detail = error.response?.data?.detail || error.message;
      console.error('[MLService] Mediclaim recommendation error:', detail);
      throw new Error(`ML Mediclaim service error: ${detail}`);
    }
  }

  public async predictSavings(params: SavingsPredictionParams) {
    try {
      const response = await this.client.post('/api/ml/predict-savings', params);
      return response.data.data;
    } catch (error: any) {
      const detail = error.response?.data?.detail || error.message;
      console.error('[MLService] Savings prediction error:', detail);
      throw new Error(`ML Savings prediction service error: ${detail}`);
    }
  }
}

export const mlService = new MLService();
