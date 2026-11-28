import { mlService } from './services/ml.service';

async function main() {
  console.log('Testing Node.js -> Python ML Service HTTP Integration...');

  // 1. Health
  const health = await mlService.getHealth();
  console.log('1. Health check response:', health);

  // 2. Mutual Funds
  const mf = await mlService.recommendMutualFunds({
    amount: 15000,
    duration_years: 5,
    risk_preference: 'Medium',
    investment_type: 'SIP',
    top_n: 2,
  });
  console.log('2. MF Recommendations count:', mf?.length, 'First fund:', mf?.[0]?.scheme_name);

  // 3. ETFs
  const etfs = await mlService.recommendETFs({
    amount: 25000,
    horizon_years: 3,
    risk_tolerance: 'High',
    asset_preference: 'Sectoral Equity',
    investment_goal: 'Aggressive Growth',
    top_n: 2,
  });
  console.log('3. ETF Recommendations count:', etfs?.length, 'First ETF:', etfs?.[0]?.ticker);

  // 4. Mediclaim
  const med = await mlService.recommendMediclaim({
    age: 30,
    income: 800000,
    family_size: 3,
    required_coverage: 1000000,
    budget: 15000,
    top_n: 2,
  });
  console.log('4. Mediclaim Recommendations count:', med?.length, 'First Policy:', med?.[0]?.plan_name);

  // 5. Savings
  const savings = await mlService.predictSavings({
    income: 70000,
    age: 29,
    rent: 18000,
    groceries: 9000,
    insurance: 2500,
    transport: 3500,
    eating_out: 3000,
    entertainment: 2000,
    healthcare: 1500,
    utilities: 3000,
    education: 0,
    miscellaneous: 2000,
    occupation: 'salaried',
  });
  console.log('5. Savings Prediction:', savings);

  console.log('\nSUCCESS: Node.js Backend communicated seamlessly with Python ML service for all 4 models!');
}

main().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
