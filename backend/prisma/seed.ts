import {
  PrismaClient,
  AccountType,
  CategoryType,
  PaymentMethod,
  GoalStatus,
  InvestmentType,
  SavingType,
  SavingSource,
  IncomeSourceType,
  ExpenseSource,
} from '@prisma/client';
import { hashPassword } from '../src/utils/password';

const prisma = new PrismaClient();

function utcDate(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
}

interface SeedAccountDef {
  name: string;
  type: AccountType;
  institutionName: string;
  accountNumberMasked: string;
  balance: number;
}

interface SeedCategoryDef {
  name: string;
  type: CategoryType;
  color: string;
  icon?: string;
}

interface SeedIncomeDef {
  accountName: string;
  categoryName: string;
  source: string;
  description: string;
  amount: number;
  year: number;
  month: number;
  day: number;
}

interface SeedExpenseDef {
  accountName: string;
  categoryName: string;
  merchant: string;
  description: string;
  amount: number;
  year: number;
  month: number;
  day: number;
  paymentMethod: PaymentMethod;
  notes?: string;
}

interface SeedBudgetDef {
  categoryName: string;
  name: string;
  amount: number;
}

interface SeedGoalContributionDef {
  amount: number;
  year: number;
  month: number;
  day: number;
  note: string;
}

interface SeedGoalDef {
  name: string;
  description: string;
  category: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  targetAmount: number;
  targetDate: Date;
  monthlyContribution: number;
  accountName: string;
  savingType: SavingType;
  contributions: SeedGoalContributionDef[];
}

interface SeedStandaloneSavingDef {
  accountName: string;
  name: string;
  type: SavingType;
  source: SavingSource;
  amount: number;
  year: number;
  month: number;
  day: number;
  note: string;
}

interface SeedInvestmentDef {
  accountName: string;
  name: string;
  symbol: string;
  type: InvestmentType;
  investedAmount: number;
  currentValue: number;
  quantity: number;
  purchasePrice: number;
  currentPrice: number;
  purchaseDate: Date;
  notes?: string;
}

interface SeedInvestmentPlanDef {
  name: string;
  assetType: InvestmentType;
  plannedAmount: number;
  contributionFreq: string;
  status: string;
  targetDate?: Date;
  notes?: string;
}

interface UserSeedProfile {
  name: string;
  email: string;
  password: string;
  accounts: SeedAccountDef[];
  categories: SeedCategoryDef[];
  incomes: SeedIncomeDef[];
  expenses: SeedExpenseDef[];
  budgets: SeedBudgetDef[];
  budgetMonths: Array<{ year: number; month: number }>;
  goals: SeedGoalDef[];
  standaloneSavings: SeedStandaloneSavingDef[];
  investments: SeedInvestmentDef[];
  investmentPlans: SeedInvestmentPlanDef[];
}

const FIVE_MONTHS_2026 = [
  { year: 2026, month: 8 },
  { year: 2026, month: 9 },
  { year: 2026, month: 10 },
  { year: 2026, month: 11 },
  { year: 2026, month: 12 },
];

async function clearUserFinancialData(userId: string) {
  await prisma.$transaction([
    prisma.aIConversation.deleteMany({ where: { userId } }),
    prisma.report.deleteMany({ where: { userId } }),
    prisma.notification.deleteMany({ where: { userId } }),
    prisma.receiptScan.deleteMany({ where: { userId } }),
    prisma.importJob.deleteMany({ where: { userId } }),
    prisma.saving.deleteMany({ where: { userId } }),
    prisma.goal.deleteMany({ where: { userId } }),
    prisma.budget.deleteMany({ where: { userId } }),
    prisma.expense.deleteMany({ where: { userId } }),
    prisma.income.deleteMany({ where: { userId } }),
    prisma.portfolioSnapshot.deleteMany({ where: { userId } }),
    prisma.investmentPlan.deleteMany({ where: { userId } }),
    prisma.investment.deleteMany({ where: { userId } }),
    prisma.account.deleteMany({ where: { userId } }),
    prisma.category.deleteMany({ where: { userId } }),
  ]);
}

async function seedProfile(profile: UserSeedProfile) {
  const passwordHash = await hashPassword(profile.password);

  // Upsert user with proper bcrypt hash and profile identity
  const user = await prisma.user.upsert({
    where: { email: profile.email },
    update: {
      name: profile.name,
      passwordHash,
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      isActive: true,
    },
    create: {
      name: profile.name,
      email: profile.email,
      passwordHash,
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      isActive: true,
    },
  });

  const userId = user.id;

  // Wipe only this user's data so seed runs idempotently without affecting other users
  await clearUserFinancialData(userId);

  // 1. Accounts
  const accountMap: Record<string, string> = {};
  for (const acc of profile.accounts) {
    const created = await prisma.account.create({
      data: {
        userId,
        name: acc.name,
        type: acc.type,
        institutionName: acc.institutionName,
        accountNumberMasked: acc.accountNumberMasked,
        balance: acc.balance,
        currency: 'INR',
        isActive: true,
      },
    });
    accountMap[acc.name] = created.id;
  }

  // 2. Categories (strictly user-scoped)
  const categoryMap: Record<string, string> = {};
  for (const cat of profile.categories) {
    const created = await prisma.category.create({
      data: {
        userId,
        name: cat.name,
        type: cat.type,
        color: cat.color,
        icon: cat.icon ?? null,
        isSystem: false,
        isActive: true,
      },
    });
    categoryMap[cat.name] = created.id;
  }

  // 3. Incomes (Aug–Dec 2026)
  await prisma.income.createMany({
    data: profile.incomes.map((inc) => ({
      userId,
      accountId: accountMap[inc.accountName],
      categoryId: categoryMap[inc.categoryName] ?? null,
      source: inc.source,
      description: inc.description,
      amount: inc.amount,
      date: utcDate(inc.year, inc.month, inc.day),
      currency: 'INR',
      sourceType: IncomeSourceType.MANUAL,
    })),
  });

  // 4. Expenses (Aug–Dec 2026)
  await prisma.expense.createMany({
    data: profile.expenses.map((exp) => ({
      userId,
      accountId: accountMap[exp.accountName],
      categoryId: categoryMap[exp.categoryName] ?? null,
      merchant: exp.merchant,
      description: exp.description,
      amount: exp.amount,
      date: utcDate(exp.year, exp.month, exp.day),
      paymentMethod: exp.paymentMethod,
      currency: 'INR',
      source: ExpenseSource.MANUAL,
      notes: exp.notes ?? null,
    })),
  });

  // 5. Budgets across all seeded months
  const budgetRows: Array<{
    userId: string;
    categoryId: string;
    name: string;
    amount: number;
    month: number;
    year: number;
    currency: string;
  }> = [];

  for (const period of profile.budgetMonths) {
    for (const b of profile.budgets) {
      const categoryId = categoryMap[b.categoryName];
      if (!categoryId) {
        throw new Error(`Missing category "${b.categoryName}" for user ${profile.email}`);
      }
      budgetRows.push({
        userId,
        categoryId,
        name: b.name,
        amount: b.amount,
        month: period.month,
        year: period.year,
        currency: 'INR',
      });
    }
  }
  await prisma.budget.createMany({ data: budgetRows });

  // 6. Goals & Monthly Contribution Savings (Aug–Dec 2026)
  for (const g of profile.goals) {
    const savedTotal = g.contributions.reduce((sum, c) => sum + c.amount, 0);
    const createdGoal = await prisma.goal.create({
      data: {
        userId,
        name: g.name,
        description: g.description,
        category: g.category,
        priority: g.priority,
        targetAmount: g.targetAmount,
        currentAmount: savedTotal,
        monthlyContribution: g.monthlyContribution,
        targetDate: g.targetDate,
        status: savedTotal >= g.targetAmount ? GoalStatus.COMPLETED : GoalStatus.ACTIVE,
      },
    });

    await prisma.saving.createMany({
      data: g.contributions.map((c) => ({
        userId,
        goalId: createdGoal.id,
        accountId: accountMap[g.accountName],
        name: `${g.name} - Contribution`,
        type: g.savingType,
        source: SavingSource.SALARY,
        amount: c.amount,
        date: utcDate(c.year, c.month, c.day),
        currency: 'INR',
        note: c.note,
      })),
    });
  }

  // 7. Standalone Monthly Savings (Aug–Dec 2026)
  await prisma.saving.createMany({
    data: profile.standaloneSavings.map((s) => ({
      userId,
      accountId: accountMap[s.accountName],
      name: s.name,
      type: s.type,
      source: s.source,
      amount: s.amount,
      date: utcDate(s.year, s.month, s.day),
      currency: 'INR',
      note: s.note,
    })),
  });

  // 8. Investments, SIP Plans & Portfolio Snapshot
  await prisma.investment.createMany({
    data: profile.investments.map((inv) => ({
      userId,
      accountId: accountMap[inv.accountName],
      name: inv.name,
      symbol: inv.symbol,
      type: inv.type,
      investedAmount: inv.investedAmount,
      currentValue: inv.currentValue,
      quantity: inv.quantity,
      purchasePrice: inv.purchasePrice,
      currentPrice: inv.currentPrice,
      purchaseDate: inv.purchaseDate,
      notes: inv.notes ?? null,
    })),
  });

  await prisma.investmentPlan.createMany({
    data: profile.investmentPlans.map((plan) => ({
      userId,
      name: plan.name,
      assetType: plan.assetType,
      plannedAmount: plan.plannedAmount,
      contributionFreq: plan.contributionFreq,
      status: plan.status,
      targetDate: plan.targetDate ?? null,
      notes: plan.notes ?? null,
    })),
  });

  const totalInvested = profile.investments.reduce((s, i) => s + i.investedAmount, 0);
  const currentPortfolioValue = profile.investments.reduce((s, i) => s + i.currentValue, 0);
  const totalReturns = currentPortfolioValue - totalInvested;
  const returnPercentage = totalInvested > 0
    ? Number(((totalReturns / totalInvested) * 100).toFixed(2))
    : 0;

  await prisma.portfolioSnapshot.create({
    data: {
      userId,
      totalInvested,
      currentPortfolioValue,
      totalReturns,
      returnPercentage,
      snapshotDate: utcDate(2026, 12, 4),
    },
  });

  const totalIncome = profile.incomes.reduce((s, i) => s + i.amount, 0);
  const totalExpense = profile.expenses.reduce((s, e) => s + e.amount, 0);

  console.log(
    `✅ Seeded ${profile.email} (${profile.name}): ` +
      `${profile.accounts.length} accounts, ${profile.incomes.length} incomes (₹${totalIncome.toLocaleString('en-IN')}), ` +
      `${profile.expenses.length} expenses (₹${totalExpense.toLocaleString('en-IN')}), ` +
      `${budgetRows.length} budgets, ${profile.goals.length} goals, ${profile.investments.length} investments`
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// DATASET A — User 1: Higher Income & Vehicle/Tech Goals Profile
// ═════════════════════════════════════════════════════════════════════════════
const USER_1_PROFILE: UserSeedProfile = {
  name: 'Rathod Satyarajsinh Rajendrasinh',
  email: 'satyarajsinhrathod1733@gmail.com',
  password: 's@ty@r@jsinh1733',
  accounts: [
    {
      name: 'HDFC Salary Account',
      type: AccountType.BANK,
      institutionName: 'HDFC Bank',
      accountNumberMasked: '•••• 1733',
      balance: 245000,
    },
    {
      name: 'Paytm UPI Wallet',
      type: AccountType.WALLET,
      institutionName: 'Paytm Payments Bank',
      accountNumberMasked: '•••• 8842',
      balance: 18500,
    },
    {
      name: 'ICICI Coral Credit Card',
      type: AccountType.CREDIT_CARD,
      institutionName: 'ICICI Bank',
      accountNumberMasked: '•••• 4491',
      balance: 22000,
    },
  ],
  categories: [
    { name: 'Food', type: CategoryType.EXPENSE, color: '#D4AF37' },
    { name: 'Fuel & Transport', type: CategoryType.EXPENSE, color: '#F59E0B' },
    { name: 'Shopping', type: CategoryType.EXPENSE, color: '#38BDF8' },
    { name: 'Utilities', type: CategoryType.EXPENSE, color: '#10B981' },
    { name: 'Entertainment', type: CategoryType.EXPENSE, color: '#A855F7' },
    { name: 'Healthcare', type: CategoryType.EXPENSE, color: '#EF4444' },
    { name: 'Tech Salary', type: CategoryType.INCOME, color: '#10B981' },
    { name: 'Freelance Consulting', type: CategoryType.INCOME, color: '#D4AF37' },
  ],
  incomes: [
    // Aug 2026 — ₹96,000
    { accountName: 'HDFC Salary Account', categoryName: 'Tech Salary', source: 'Senior Backend Engineer Salary', description: 'August monthly salary credit', amount: 82000, year: 2026, month: 8, day: 1 },
    { accountName: 'HDFC Salary Account', categoryName: 'Freelance Consulting', source: 'Cloud Architecture Audit', description: 'Startup backend performance consultation', amount: 14000, year: 2026, month: 8, day: 18 },
    // Sep 2026 — ₹98,500
    { accountName: 'HDFC Salary Account', categoryName: 'Tech Salary', source: 'Senior Backend Engineer Salary', description: 'September monthly salary credit', amount: 85000, year: 2026, month: 9, day: 1 },
    { accountName: 'Paytm UPI Wallet', categoryName: 'Freelance Consulting', source: 'REST API Optimization Sprint', description: 'Freelance API sprint payout', amount: 13500, year: 2026, month: 9, day: 21 },
    // Oct 2026 — ₹1,04,000
    { accountName: 'HDFC Salary Account', categoryName: 'Tech Salary', source: 'Senior Backend Engineer Salary', description: 'October monthly salary credit', amount: 85000, year: 2026, month: 10, day: 1 },
    { accountName: 'HDFC Salary Account', categoryName: 'Tech Salary', source: 'Diwali Performance Bonus', description: 'Annual festive bonus payout', amount: 19000, year: 2026, month: 10, day: 20 },
    // Nov 2026 — ₹1,02,500
    { accountName: 'HDFC Salary Account', categoryName: 'Tech Salary', source: 'Senior Backend Engineer Salary', description: 'November monthly salary credit', amount: 88000, year: 2026, month: 11, day: 1 },
    { accountName: 'HDFC Salary Account', categoryName: 'Freelance Consulting', source: 'Microservices Migration Retainer', description: 'November weekend consulting', amount: 14500, year: 2026, month: 11, day: 19 },
    // Dec 2026 — ₹1,00,000
    { accountName: 'HDFC Salary Account', categoryName: 'Tech Salary', source: 'Senior Backend Engineer Salary', description: 'December monthly salary credit', amount: 88000, year: 2026, month: 12, day: 1 },
    { accountName: 'Paytm UPI Wallet', categoryName: 'Freelance Consulting', source: 'Database Tuning Workshop', description: 'Technical workshop honorarium', amount: 12000, year: 2026, month: 12, day: 3 },
  ],
  expenses: [
    // August 2026 (6 txns — ₹24,600)
    { accountName: 'Paytm UPI Wallet', categoryName: 'Food', merchant: 'Swiggy Instamart & Dining', description: 'Weekly groceries and dinners', amount: 5200, year: 2026, month: 8, day: 4, paymentMethod: PaymentMethod.UPI },
    { accountName: 'HDFC Salary Account', categoryName: 'Utilities', merchant: 'Torrent Power & JioFiber', description: 'Home electricity and fiber internet', amount: 3600, year: 2026, month: 8, day: 7, paymentMethod: PaymentMethod.DEBIT_CARD },
    { accountName: 'Paytm UPI Wallet', categoryName: 'Fuel & Transport', merchant: 'Shell Petrol Pump', description: 'Commute fuel refills', amount: 4200, year: 2026, month: 8, day: 12, paymentMethod: PaymentMethod.UPI },
    { accountName: 'ICICI Coral Credit Card', categoryName: 'Shopping', merchant: 'Amazon India Tech Gear', description: 'Mechanical keyboard and USB-C hub', amount: 6800, year: 2026, month: 8, day: 16, paymentMethod: PaymentMethod.CREDIT_CARD },
    { accountName: 'Paytm UPI Wallet', categoryName: 'Entertainment', merchant: 'PVR IMAX & Dining Out', description: 'Weekend movie night with friends', amount: 2600, year: 2026, month: 8, day: 22, paymentMethod: PaymentMethod.CASH },
    { accountName: 'HDFC Salary Account', categoryName: 'Healthcare', merchant: 'Apollo Pharmacy & Lab', description: 'Quarterly preventive health check', amount: 2200, year: 2026, month: 8, day: 26, paymentMethod: PaymentMethod.DEBIT_CARD },

    // September 2026 (5 txns — ₹26,300)
    { accountName: 'Paytm UPI Wallet', categoryName: 'Food', merchant: 'Zomato & Barbeque Nation', description: 'Team lunch and weekend orders', amount: 5800, year: 2026, month: 9, day: 5, paymentMethod: PaymentMethod.UPI },
    { accountName: 'HDFC Salary Account', categoryName: 'Utilities', merchant: 'PGVCL & Airtel Postpaid', description: 'Power bill and mobile plan', amount: 3900, year: 2026, month: 9, day: 9, paymentMethod: PaymentMethod.DEBIT_CARD },
    { accountName: 'Paytm UPI Wallet', categoryName: 'Fuel & Transport', merchant: 'HPCL & FASTag Recharge', description: 'Fuel and highway toll pass', amount: 4800, year: 2026, month: 9, day: 14, paymentMethod: PaymentMethod.UPI },
    { accountName: 'ICICI Coral Credit Card', categoryName: 'Shopping', merchant: 'Myntra Apparel', description: 'Formal shirts and running shoes', amount: 7500, year: 2026, month: 9, day: 19, paymentMethod: PaymentMethod.CREDIT_CARD },
    { accountName: 'ICICI Coral Credit Card', categoryName: 'Entertainment', merchant: 'PlayStation Store & Lounge', description: 'Gaming titles and weekend outing', amount: 4300, year: 2026, month: 9, day: 25, paymentMethod: PaymentMethod.CREDIT_CARD },

    // October 2026 (6 txns — ₹30,900)
    { accountName: 'Paytm UPI Wallet', categoryName: 'Food', merchant: 'BigBasket & Haldiram Sweets', description: 'Festive groceries and sweets', amount: 6400, year: 2026, month: 10, day: 3, paymentMethod: PaymentMethod.UPI },
    { accountName: 'HDFC Salary Account', categoryName: 'Utilities', merchant: 'Torrent Power & Municipal Tax', description: 'Electricity and water utilities', amount: 4100, year: 2026, month: 10, day: 8, paymentMethod: PaymentMethod.DEBIT_CARD },
    { accountName: 'Paytm UPI Wallet', categoryName: 'Fuel & Transport', merchant: 'Indian Oil & Servicing', description: 'Two-wheeler maintenance and fuel', amount: 4900, year: 2026, month: 10, day: 13, paymentMethod: PaymentMethod.CASH },
    { accountName: 'ICICI Coral Credit Card', categoryName: 'Shopping', merchant: 'Flipkart Big Billion Sale', description: 'Noise-canceling headphones and Diwali gifts', amount: 9600, year: 2026, month: 10, day: 18, paymentMethod: PaymentMethod.CREDIT_CARD },
    { accountName: 'Paytm UPI Wallet', categoryName: 'Healthcare', merchant: 'MedPlus Dental & Clinic', description: 'Dental checkup and supplements', amount: 2800, year: 2026, month: 10, day: 22, paymentMethod: PaymentMethod.UPI },
    { accountName: 'Paytm UPI Wallet', categoryName: 'Entertainment', merchant: 'BookMyShow Live Concert', description: 'Festive weekend live event passes', amount: 3100, year: 2026, month: 10, day: 27, paymentMethod: PaymentMethod.UPI },

    // November 2026 (5 txns — ₹25,400)
    { accountName: 'Paytm UPI Wallet', categoryName: 'Food', merchant: 'Zepto & The Urban Courtyard', description: 'Monthly staples and cafe meetups', amount: 5600, year: 2026, month: 11, day: 4, paymentMethod: PaymentMethod.UPI },
    { accountName: 'HDFC Salary Account', categoryName: 'Utilities', merchant: 'Torrent Power & JioFiber', description: 'Electricity and broadband renewal', amount: 4200, year: 2026, month: 11, day: 10, paymentMethod: PaymentMethod.DEBIT_CARD },
    { accountName: 'Paytm UPI Wallet', categoryName: 'Fuel & Transport', merchant: 'Bharat Petroleum & Uber', description: 'Fuel and airport cab transfers', amount: 4600, year: 2026, month: 11, day: 15, paymentMethod: PaymentMethod.UPI },
    { accountName: 'ICICI Coral Credit Card', categoryName: 'Shopping', merchant: 'Uniqlo & Decathlon', description: 'Winter jackets and fitness gear', amount: 7800, year: 2026, month: 11, day: 21, paymentMethod: PaymentMethod.CREDIT_CARD },
    { accountName: 'HDFC Salary Account', categoryName: 'Healthcare', merchant: 'Sterling Diagnostics', description: 'Eye care and prescription glasses', amount: 3200, year: 2026, month: 11, day: 26, paymentMethod: PaymentMethod.DEBIT_CARD },

    // December 2026 (5 txns, Dec 1–4 — ₹22,900)
    { accountName: 'Paytm UPI Wallet', categoryName: 'Food', merchant: 'Swiggy & Artisanal Roasters', description: 'Weekly groceries and dinner orders', amount: 5100, year: 2026, month: 12, day: 1, paymentMethod: PaymentMethod.UPI },
    { accountName: 'HDFC Salary Account', categoryName: 'Utilities', merchant: 'Torrent Power & JioFiber', description: 'December electricity and internet bill', amount: 3800, year: 2026, month: 12, day: 2, paymentMethod: PaymentMethod.DEBIT_CARD },
    { accountName: 'Paytm UPI Wallet', categoryName: 'Fuel & Transport', merchant: 'Shell Fuel & Ride Share', description: 'Commute fuel top-up', amount: 4300, year: 2026, month: 12, day: 2, paymentMethod: PaymentMethod.UPI },
    { accountName: 'ICICI Coral Credit Card', categoryName: 'Shopping', merchant: 'Apple Store & Tata Cliq', description: 'Smartwatch band and winter office wear', amount: 7200, year: 2026, month: 12, day: 3, paymentMethod: PaymentMethod.CREDIT_CARD },
    { accountName: 'Paytm UPI Wallet', categoryName: 'Entertainment', merchant: 'IMAX Tickets & Streaming', description: 'Movie screening and OTT bundle', amount: 2500, year: 2026, month: 12, day: 4, paymentMethod: PaymentMethod.CASH },
  ],
  budgetMonths: FIVE_MONTHS_2026,
  budgets: [
    { categoryName: 'Food', name: 'Food', amount: 8000 },
    { categoryName: 'Fuel & Transport', name: 'Transport', amount: 6000 },
    { categoryName: 'Shopping', name: 'Shopping', amount: 10000 },
    { categoryName: 'Utilities', name: 'Bills', amount: 5000 },
  ],
  goals: [
    {
      name: 'Bike',
      description: 'Down payment and on-road accessories for performance cruiser bike',
      category: 'Vehicle',
      priority: 'HIGH',
      targetAmount: 100000,
      targetDate: utcDate(2027, 6, 30),
      monthlyContribution: 7500,
      accountName: 'HDFC Salary Account',
      savingType: SavingType.VEHICLE,
      contributions: [
        { amount: 6000, year: 2026, month: 8, day: 10, note: 'August salary transfer for Bike goal' },
        { amount: 7000, year: 2026, month: 9, day: 10, note: 'September Bike fund deposit' },
        { amount: 7000, year: 2026, month: 10, day: 10, note: 'October festive allocation for Bike' },
        { amount: 7000, year: 2026, month: 11, day: 10, note: 'November monthly Bike contribution' },
        { amount: 8000, year: 2026, month: 12, day: 3, note: 'December accelerated Bike savings' },
      ],
    },
    {
      name: 'New Car',
      description: 'Long-term down payment fund for compact SUV upgrade',
      category: 'Vehicle',
      priority: 'MEDIUM',
      targetAmount: 800000,
      targetDate: utcDate(2028, 12, 31),
      monthlyContribution: 24000,
      accountName: 'HDFC Salary Account',
      savingType: SavingType.VEHICLE,
      contributions: [
        { amount: 22000, year: 2026, month: 8, day: 15, note: 'August New Car corpus transfer' },
        { amount: 24000, year: 2026, month: 9, day: 15, note: 'September New Car corpus transfer' },
        { amount: 26000, year: 2026, month: 10, day: 21, note: 'October bonus boost to Car fund' },
        { amount: 24000, year: 2026, month: 11, day: 15, note: 'November New Car corpus transfer' },
        { amount: 24000, year: 2026, month: 12, day: 3, note: 'December New Car corpus transfer' },
      ],
    },
  ],
  standaloneSavings: [
    { accountName: 'HDFC Salary Account', name: 'Emergency Fund FD Top-up (Aug)', type: SavingType.EMERGENCY, source: SavingSource.SALARY, amount: 15000, year: 2026, month: 8, day: 20, note: 'HDFC auto-sweep emergency FD reserve' },
    { accountName: 'HDFC Salary Account', name: 'Emergency Fund FD Top-up (Sep)', type: SavingType.EMERGENCY, source: SavingSource.SALARY, amount: 15000, year: 2026, month: 9, day: 20, note: 'HDFC auto-sweep emergency FD reserve' },
    { accountName: 'HDFC Salary Account', name: 'Emergency Fund FD Top-up (Oct)', type: SavingType.EMERGENCY, source: SavingSource.BONUS, amount: 18000, year: 2026, month: 10, day: 24, note: 'Diwali surplus transferred to FD' },
    { accountName: 'HDFC Salary Account', name: 'Emergency Fund FD Top-up (Nov)', type: SavingType.EMERGENCY, source: SavingSource.SALARY, amount: 15000, year: 2026, month: 11, day: 20, note: 'HDFC auto-sweep emergency FD reserve' },
    { accountName: 'HDFC Salary Account', name: 'Emergency Fund FD Top-up (Dec)', type: SavingType.EMERGENCY, source: SavingSource.SALARY, amount: 16000, year: 2026, month: 12, day: 4, note: 'December emergency FD allocation' },
  ],
  investments: [
    {
      accountName: 'HDFC Salary Account',
      name: 'UTI Nifty 50 Index Fund',
      symbol: 'NIFTY50',
      type: InvestmentType.MUTUAL_FUND,
      investedAmount: 125000,
      currentValue: 142800,
      quantity: 820,
      purchasePrice: 152.44,
      currentPrice: 174.15,
      purchaseDate: utcDate(2026, 8, 5),
      notes: 'Core monthly Nifty 50 index SIP',
    },
    {
      accountName: 'HDFC Salary Account',
      name: 'HDFC Emergency High-Yield FD',
      symbol: 'HDFCFD',
      type: InvestmentType.FIXED_DEPOSIT,
      investedAmount: 150000,
      currentValue: 156400,
      quantity: 1,
      purchasePrice: 150000,
      currentPrice: 156400,
      purchaseDate: utcDate(2026, 8, 20),
      notes: '7.25% p.a. sweep-in emergency deposit',
    },
    {
      accountName: 'HDFC Salary Account',
      name: 'Parag Parikh Flexi Cap Direct',
      symbol: 'PPFAS',
      type: InvestmentType.MUTUAL_FUND,
      investedAmount: 65000,
      currentValue: 73900,
      quantity: 920,
      purchasePrice: 70.65,
      currentPrice: 80.33,
      purchaseDate: utcDate(2026, 9, 10),
      notes: 'Long-term diversified equity allocation',
    },
  ],
  investmentPlans: [
    {
      name: 'Nifty 50 Index Monthly SIP',
      assetType: InvestmentType.MUTUAL_FUND,
      plannedAmount: 15000,
      contributionFreq: 'MONTHLY',
      status: 'ACTIVE',
      targetDate: utcDate(2031, 12, 31),
      notes: 'Automated 5th-of-month Nifty 50 SIP',
    },
    {
      name: 'Emergency Reserve Auto-FD',
      assetType: InvestmentType.FIXED_DEPOSIT,
      plannedAmount: 10000,
      contributionFreq: 'MONTHLY',
      status: 'ACTIVE',
      targetDate: utcDate(2027, 6, 30),
      notes: 'Monthly ladder FD top-up',
    },
  ],
};

// ═════════════════════════════════════════════════════════════════════════════
// DATASET B — User 2: Moderate Income & Travel/Gadget Goals Profile
// ═════════════════════════════════════════════════════════════════════════════
const USER_2_PROFILE: UserSeedProfile = {
  name: 'Prince Raiyani',
  email: 'raiyaniprince7@gmail.com',
  password: 'prince@2006',
  accounts: [
    {
      name: 'SBI Savings Account',
      type: AccountType.BANK,
      institutionName: 'State Bank of India',
      accountNumberMasked: '•••• 9204',
      balance: 114000,
    },
    {
      name: 'Axis Liberty Debit Account',
      type: AccountType.DEBIT_CARD,
      institutionName: 'Axis Bank',
      accountNumberMasked: '•••• 3187',
      balance: 28600,
    },
  ],
  categories: [
    { name: 'Rent & PG', type: CategoryType.EXPENSE, color: '#3B82F6' },
    { name: 'Food & Dining', type: CategoryType.EXPENSE, color: '#D4AF37' },
    { name: 'Travel', type: CategoryType.EXPENSE, color: '#F59E0B' },
    { name: 'Subscriptions', type: CategoryType.EXPENSE, color: '#EC4899' },
    { name: 'Groceries', type: CategoryType.EXPENSE, color: '#10B981' },
    { name: 'Electronics', type: CategoryType.EXPENSE, color: '#8B5CF6' },
    { name: 'Developer Salary', type: CategoryType.INCOME, color: '#10B981' },
    { name: 'UI Freelance', type: CategoryType.INCOME, color: '#D4AF37' },
  ],
  incomes: [
    // Aug 2026 — ₹55,000
    { accountName: 'SBI Savings Account', categoryName: 'Developer Salary', source: 'Frontend Engineer Salary', description: 'August monthly salary deposit', amount: 55000, year: 2026, month: 8, day: 2 },
    // Sep 2026 — ₹60,000
    { accountName: 'SBI Savings Account', categoryName: 'Developer Salary', source: 'Frontend Engineer Salary', description: 'September monthly salary deposit', amount: 55000, year: 2026, month: 9, day: 2 },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'UI Freelance', source: 'Landing Page Redesign', description: 'Freelance React landing page project', amount: 5000, year: 2026, month: 9, day: 20 },
    // Oct 2026 — ₹65,000
    { accountName: 'SBI Savings Account', categoryName: 'Developer Salary', source: 'Frontend Engineer Salary', description: 'October monthly salary deposit', amount: 58000, year: 2026, month: 10, day: 2 },
    { accountName: 'SBI Savings Account', categoryName: 'Developer Salary', source: 'Quarterly Appreciation Bonus', description: 'Q3 performance bonus', amount: 7000, year: 2026, month: 10, day: 22 },
    // Nov 2026 — ₹58,000
    { accountName: 'SBI Savings Account', categoryName: 'Developer Salary', source: 'Frontend Engineer Salary', description: 'November monthly salary deposit', amount: 58000, year: 2026, month: 11, day: 2 },
    // Dec 2026 — ₹62,500
    { accountName: 'SBI Savings Account', categoryName: 'Developer Salary', source: 'Frontend Engineer Salary', description: 'December monthly salary deposit', amount: 58000, year: 2026, month: 12, day: 1 },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'UI Freelance', source: 'Design System Component Audit', description: 'Weekend UI component sprint', amount: 4500, year: 2026, month: 12, day: 3 },
  ],
  expenses: [
    // August 2026 (6 txns — ₹21,200)
    { accountName: 'SBI Savings Account', categoryName: 'Rent & PG', merchant: 'Stanza Living Residence', description: 'Monthly PG rent and twin-sharing utilities', amount: 9500, year: 2026, month: 8, day: 3, paymentMethod: PaymentMethod.BANK_TRANSFER },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'Groceries', merchant: 'D-Mart Ready', description: 'Monthly dry rations and dairy', amount: 2600, year: 2026, month: 8, day: 8, paymentMethod: PaymentMethod.UPI },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'Food & Dining', merchant: 'Zomato & Chai Point', description: 'Workday tiffins and weekend pizza', amount: 3600, year: 2026, month: 8, day: 14, paymentMethod: PaymentMethod.UPI },
    { accountName: 'SBI Savings Account', categoryName: 'Travel', merchant: 'IRCTC Vande Bharat', description: 'Weekend home visit train tickets', amount: 2400, year: 2026, month: 8, day: 19, paymentMethod: PaymentMethod.DEBIT_CARD },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'Subscriptions', merchant: 'Spotify, iCloud & YouTube', description: 'Monthly digital subscriptions', amount: 1100, year: 2026, month: 8, day: 23, paymentMethod: PaymentMethod.DEBIT_CARD },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'Electronics', merchant: 'Anker Store Online', description: 'Braided USB-C fast charging cable', amount: 2000, year: 2026, month: 8, day: 27, paymentMethod: PaymentMethod.CASH },

    // September 2026 (5 txns — ₹22,900)
    { accountName: 'SBI Savings Account', categoryName: 'Rent & PG', merchant: 'Stanza Living Residence', description: 'September PG rent and Wi-Fi', amount: 9500, year: 2026, month: 9, day: 3, paymentMethod: PaymentMethod.BANK_TRANSFER },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'Food & Dining', merchant: 'Honest Restaurant & Zomato', description: 'Dinners and coffee shop hangouts', amount: 4200, year: 2026, month: 9, day: 10, paymentMethod: PaymentMethod.UPI },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'Groceries', merchant: 'Reliance Fresh Signature', description: 'Fresh produce and snacks', amount: 2900, year: 2026, month: 9, day: 15, paymentMethod: PaymentMethod.DEBIT_CARD },
    { accountName: 'SBI Savings Account', categoryName: 'Travel', merchant: 'RedBus & Udaipur Stay', description: 'Long weekend Rajasthan bus trip', amount: 3800, year: 2026, month: 9, day: 22, paymentMethod: PaymentMethod.UPI },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'Subscriptions', merchant: 'Figma, Notion & Netflix', description: 'Design workspace and streaming', amount: 2500, year: 2026, month: 9, day: 26, paymentMethod: PaymentMethod.DEBIT_CARD },

    // October 2026 (6 txns — ₹24,600)
    { accountName: 'SBI Savings Account', categoryName: 'Rent & PG', merchant: 'Stanza Living Residence', description: 'October PG rent and electricity share', amount: 9800, year: 2026, month: 10, day: 3, paymentMethod: PaymentMethod.BANK_TRANSFER },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'Food & Dining', merchant: 'Sankalp Dosa & Swiggy', description: 'Navratri dinner and midnight snacks', amount: 4100, year: 2026, month: 10, day: 11, paymentMethod: PaymentMethod.UPI },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'Groceries', merchant: 'Blinkit Express Mart', description: 'Breakfast cereals and household items', amount: 2700, year: 2026, month: 10, day: 16, paymentMethod: PaymentMethod.CASH },
    { accountName: 'SBI Savings Account', categoryName: 'Electronics', merchant: 'Croma Digital', description: 'Logitech MX Anywhere compact mouse', amount: 4400, year: 2026, month: 10, day: 20, paymentMethod: PaymentMethod.DEBIT_CARD },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'Travel', merchant: 'GSRTC Volvo & Metro Card', description: 'Daily metro pass and intercity travel', amount: 2100, year: 2026, month: 10, day: 24, paymentMethod: PaymentMethod.UPI },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'Subscriptions', merchant: 'GitHub Copilot & Spotify', description: 'Developer AI tooling and music', amount: 1500, year: 2026, month: 10, day: 28, paymentMethod: PaymentMethod.DEBIT_CARD },

    // November 2026 (5 txns — ₹19,800)
    { accountName: 'SBI Savings Account', categoryName: 'Rent & PG', merchant: 'Stanza Living Residence', description: 'November PG rent', amount: 9500, year: 2026, month: 11, day: 3, paymentMethod: PaymentMethod.BANK_TRANSFER },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'Food & Dining', merchant: 'La Pinoz & College Canteen', description: 'Lunch boxes and pizza night', amount: 3700, year: 2026, month: 11, day: 9, paymentMethod: PaymentMethod.UPI },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'Groceries', merchant: 'D-Mart Supermarket', description: 'Monthly provisions', amount: 2800, year: 2026, month: 11, day: 14, paymentMethod: PaymentMethod.DEBIT_CARD },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'Travel', merchant: 'Rapido & Ahmedabad Metro', description: 'Office commute rides', amount: 2200, year: 2026, month: 11, day: 20, paymentMethod: PaymentMethod.UPI },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'Subscriptions', merchant: 'Netflix, Prime & iCloud', description: 'Monthly subscriptions bundle', amount: 1600, year: 2026, month: 11, day: 25, paymentMethod: PaymentMethod.DEBIT_CARD },

    // December 2026 (5 txns, Dec 1–4 — ₹18,900)
    { accountName: 'SBI Savings Account', categoryName: 'Rent & PG', merchant: 'Stanza Living Residence', description: 'December PG rent', amount: 9500, year: 2026, month: 12, day: 1, paymentMethod: PaymentMethod.BANK_TRANSFER },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'Food & Dining', merchant: 'Zomato & Blue Tokai Cafe', description: 'Coffee and weekend lunch', amount: 3400, year: 2026, month: 12, day: 2, paymentMethod: PaymentMethod.UPI },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'Travel', merchant: 'MakeMyTrip Train Advance', description: 'Early rail booking towards winter trip', amount: 2200, year: 2026, month: 12, day: 2, paymentMethod: PaymentMethod.DEBIT_CARD },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'Groceries', merchant: 'Blinkit Daily Essentials', description: 'Fruit basket and milk tokens', amount: 2100, year: 2026, month: 12, day: 3, paymentMethod: PaymentMethod.CASH },
    { accountName: 'Axis Liberty Debit Account', categoryName: 'Electronics', merchant: 'Croma Accessories Desk', description: 'Laptop sleeve and screen cleaner', amount: 1700, year: 2026, month: 12, day: 4, paymentMethod: PaymentMethod.UPI },
  ],
  budgetMonths: FIVE_MONTHS_2026,
  budgets: [
    { categoryName: 'Rent & PG', name: 'Rent & Bills', amount: 12000 },
    { categoryName: 'Food & Dining', name: 'Food', amount: 6000 },
    { categoryName: 'Travel', name: 'Travel', amount: 4000 },
    { categoryName: 'Subscriptions', name: 'Entertainment', amount: 3000 },
  ],
  goals: [
    {
      name: 'MacBook Pro',
      description: '14-inch MacBook Pro M4 Pro upgrade for development and UI design',
      category: 'Electronics',
      priority: 'HIGH',
      targetAmount: 150000,
      targetDate: utcDate(2027, 6, 30),
      monthlyContribution: 13500,
      accountName: 'SBI Savings Account',
      savingType: SavingType.PERSONAL,
      contributions: [
        { amount: 12000, year: 2026, month: 8, day: 10, note: 'August laptop savings transfer' },
        { amount: 13000, year: 2026, month: 9, day: 10, note: 'September MacBook Pro reserve' },
        { amount: 13000, year: 2026, month: 10, day: 10, note: 'October salary contribution' },
        { amount: 13500, year: 2026, month: 11, day: 10, note: 'November MacBook Pro savings' },
        { amount: 13500, year: 2026, month: 12, day: 3, note: 'December MacBook Pro contribution' },
      ],
    },
    {
      name: 'Manali Trip',
      description: 'Winter backpacking and Solang Valley trip with college friends',
      category: 'Travel',
      priority: 'MEDIUM',
      targetAmount: 40000,
      targetDate: utcDate(2027, 2, 28),
      monthlyContribution: 6000,
      accountName: 'Axis Liberty Debit Account',
      savingType: SavingType.TRAVEL,
      contributions: [
        { amount: 5000, year: 2026, month: 8, day: 14, note: 'August Manali trip kickoff' },
        { amount: 5500, year: 2026, month: 9, day: 14, note: 'September travel fund save' },
        { amount: 6000, year: 2026, month: 10, day: 14, note: 'October Manali reserve' },
        { amount: 5500, year: 2026, month: 11, day: 14, note: 'November trip contribution' },
        { amount: 6000, year: 2026, month: 12, day: 4, note: 'December Manali trip top-up' },
      ],
    },
  ],
  standaloneSavings: [
    { accountName: 'SBI Savings Account', name: 'Liquid Fund Reserve (Aug)', type: SavingType.EMERGENCY, source: SavingSource.SALARY, amount: 7000, year: 2026, month: 8, day: 25, note: 'Liquid fund safety buffer' },
    { accountName: 'SBI Savings Account', name: 'Liquid Fund Reserve (Sep)', type: SavingType.EMERGENCY, source: SavingSource.FREELANCE, amount: 8000, year: 2026, month: 9, day: 25, note: 'Freelance surplus into Liquid Fund' },
    { accountName: 'SBI Savings Account', name: 'Liquid Fund Reserve (Oct)', type: SavingType.EMERGENCY, source: SavingSource.BONUS, amount: 9500, year: 2026, month: 10, day: 25, note: 'Bonus parked in liquid reserve' },
    { accountName: 'SBI Savings Account', name: 'Liquid Fund Reserve (Nov)', type: SavingType.EMERGENCY, source: SavingSource.SALARY, amount: 7500, year: 2026, month: 11, day: 25, note: 'Monthly liquid reserve deposit' },
    { accountName: 'SBI Savings Account', name: 'Liquid Fund Reserve (Dec)', type: SavingType.EMERGENCY, source: SavingSource.SALARY, amount: 8000, year: 2026, month: 12, day: 4, note: 'December liquid fund reserve' },
  ],
  investments: [
    {
      accountName: 'SBI Savings Account',
      name: 'Nippon India Gold ETF / Digital Gold',
      symbol: 'GOLDBEES',
      type: InvestmentType.GOLD,
      investedAmount: 35000,
      currentValue: 39400,
      quantity: 560,
      purchasePrice: 62.5,
      currentPrice: 70.36,
      purchaseDate: utcDate(2026, 8, 12),
      notes: 'Steady monthly digital gold & Gold ETF hedge',
    },
    {
      accountName: 'SBI Savings Account',
      name: 'Mirae Asset ELSS Tax Saver Fund',
      symbol: 'MIRAEELSS',
      type: InvestmentType.MUTUAL_FUND,
      investedAmount: 45000,
      currentValue: 50900,
      quantity: 900,
      purchasePrice: 50.0,
      currentPrice: 56.56,
      purchaseDate: utcDate(2026, 8, 18),
      notes: 'Section 80C tax-saving equity SIP',
    },
    {
      accountName: 'SBI Savings Account',
      name: 'Parag Parikh Liquid Fund',
      symbol: 'PPLIQUID',
      type: InvestmentType.MUTUAL_FUND,
      investedAmount: 30000,
      currentValue: 31800,
      quantity: 22.5,
      purchasePrice: 1333.33,
      currentPrice: 1413.33,
      purchaseDate: utcDate(2026, 9, 5),
      notes: 'Instant-redemption short-term liquid fund',
    },
  ],
  investmentPlans: [
    {
      name: 'ELSS Tax Saver Monthly SIP',
      assetType: InvestmentType.MUTUAL_FUND,
      plannedAmount: 5000,
      contributionFreq: 'MONTHLY',
      status: 'ACTIVE',
      targetDate: utcDate(2029, 12, 31),
      notes: 'Monthly Section 80C ELSS SIP',
    },
    {
      name: 'Digital Gold Accumulation',
      assetType: InvestmentType.GOLD,
      plannedAmount: 3000,
      contributionFreq: 'MONTHLY',
      status: 'ACTIVE',
      targetDate: utcDate(2028, 6, 30),
      notes: 'Gold ETF systematic monthly purchase',
    },
  ],
};

async function main() {
  console.log('\n🚀 Running FinWise AI dual-user 5-month seed (Aug 2026 – Dec 2026)...\n');
  await seedProfile(USER_1_PROFILE);
  await seedProfile(USER_2_PROFILE);
  console.log('\n🎉 Both user datasets seeded cleanly with strict user-level isolation!\n');
}

main()
  .catch((err) => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
