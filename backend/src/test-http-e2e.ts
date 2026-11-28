import axios from 'axios';
import { generateAccessToken } from './utils/tokens';

async function testHttpEndpoints() {
  console.log('--- Testing Live Express Backend Endpoints via HTTP ---');

  const token = generateAccessToken({
    userId: 'test-user-id-12345',
    sessionId: 'test-session-id-12345',
  });

  const client = axios.create({
    baseURL: 'http://localhost:5000/api',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  // 1. Mutual Funds
  const mfRes = await client.post('/investments/recommendations/mutual-funds', {
    amount: 15000,
    duration_years: 5,
    risk_preference: 'Medium',
    investment_type: 'SIP',
    top_n: 2,
  });
  console.log('✓ POST /investments/recommendations/mutual-funds -> 200 OK');
  console.log('  Returned:', mfRes.data.data?.length, 'funds. Top match:', mfRes.data.data?.[0]?.scheme_name);

  // 2. ETFs
  const etfRes = await client.post('/investments/recommendations/etfs', {
    amount: 25000,
    horizon_years: 3,
    risk_tolerance: 'High',
    asset_preference: 'Sectoral Equity',
    investment_goal: 'Aggressive Growth',
    top_n: 2,
  });
  console.log('✓ POST /investments/recommendations/etfs -> 200 OK');
  console.log('  Returned:', etfRes.data.data?.length, 'ETFs. Top match:', etfRes.data.data?.[0]?.ticker);

  // 3. Mediclaim
  const medRes = await client.post('/investments/recommendations/mediclaim', {
    age: 30,
    income: 800000,
    family_size: 3,
    required_coverage: 1000000,
    budget: 15000,
    top_n: 2,
  });
  console.log('✓ POST /investments/recommendations/mediclaim -> 200 OK');
  console.log('  Returned:', medRes.data.data?.length, 'policies. Top match:', medRes.data.data?.[0]?.plan_name);

  // 4. Savings Prediction
  const savRes = await client.post('/savings/predict', {
    income: 60000,
    age: 28,
    rent: 12000,
    groceries: 7000,
    insurance: 2000,
    transport: 2500,
    eating_out: 3000,
    entertainment: 2000,
    healthcare: 1000,
    utilities: 2000,
    education: 0,
    miscellaneous: 1500,
    occupation: 'salaried',
  });
  console.log('✓ POST /savings/predict -> 200 OK');
  console.log('  Predicted Monthly Savings: ₹' + savRes.data.prediction?.predicted_monthly_savings);

  console.log('\n======================================================');
  console.log('ALL BACKEND EXPRESS ROUTES INTEGRATED & PASSED E2E!');
  console.log('======================================================');
}

testHttpEndpoints().catch(err => {
  console.error('E2E Test Failed:', err.response?.data || err.message);
  process.exit(1);
});
