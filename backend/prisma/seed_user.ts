import { PrismaClient, AccountType, CategoryType, PaymentMethod, GoalStatus, InvestmentType } from '@prisma/client';

const prisma = new PrismaClient();

async function seed() {
  const email = 'aksh@gmail.com';
  console.log(`Seeding realistic financial data in PostgreSQL for: ${email}...`);

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new Error(`User with email ${email} not found in database.`);
  }

  const userId = user.id;

  // 1. Create or Find Accounts
  let bankAccount = await prisma.account.findFirst({ where: { userId, name: 'HDFC Salary Account' } });
  if (!bankAccount) {
    bankAccount = await prisma.account.create({
      data: {
        userId,
        name: 'HDFC Salary Account',
        type: AccountType.BANK,
        institutionName: 'HDFC Bank',
        accountNumberMasked: '•••• 4829',
        balance: 142500.00,
        currency: 'INR',
      },
    });
  }

  // 2. Create or Find Categories
  const categoriesDef = [
    { name: 'Housing & Rent', type: CategoryType.EXPENSE, color: '#3B82F6' },
    { name: 'Groceries', type: CategoryType.EXPENSE, color: '#10B981' },
    { name: 'Utilities', type: CategoryType.EXPENSE, color: '#F59E0B' },
    { name: 'Dining Out', type: CategoryType.EXPENSE, color: '#EF4444' },
    { name: 'Transportation', type: CategoryType.EXPENSE, color: '#8B5CF6' },
    { name: 'Entertainment', type: CategoryType.EXPENSE, color: '#EC4899' },
    { name: 'Salary', type: CategoryType.INCOME, color: '#10B981' },
  ];

  const catMap: Record<string, string> = {};
  for (const c of categoriesDef) {
    let cat = await prisma.category.findFirst({ where: { userId, name: c.name } });
    if (!cat) {
      cat = await prisma.category.create({
        data: {
          userId,
          name: c.name,
          type: c.type,
          color: c.color,
        },
      });
    }
    catMap[c.name] = cat.id;
  }

  // 3. Seed Income
  const existingIncomes = await prisma.income.count({ where: { userId } });
  if (existingIncomes === 0) {
    const octSalary = new Date();
    octSalary.setDate(1);

    const octBonus = new Date();
    octBonus.setDate(15);

    await prisma.income.createMany({
      data: [
        {
          userId,
          accountId: bankAccount.id,
          source: 'Monthly Tech Salary',
          description: 'Primary software engineering salary',
          amount: 85000.00,
          date: octSalary,
          currency: 'INR',
          categoryId: catMap['Salary'],
        },
        {
          userId,
          accountId: bankAccount.id,
          source: 'Freelance UI Design',
          description: 'Consulting milestone payment',
          amount: 15000.00,
          date: octBonus,
          currency: 'INR',
          categoryId: catMap['Salary'],
        },
      ],
    });
    console.log('✅ Incomes seeded');
  }

  // 4. Seed Expenses
  const existingExpenses = await prisma.expense.count({ where: { userId } });
  if (existingExpenses === 0) {
    const now = new Date();
    const d1 = new Date(now.getFullYear(), now.getMonth(), 2);
    const d2 = new Date(now.getFullYear(), now.getMonth(), 5);
    const d3 = new Date(now.getFullYear(), now.getMonth(), 8);
    const d4 = new Date(now.getFullYear(), now.getMonth(), 12);
    const d5 = new Date(now.getFullYear(), now.getMonth(), 16);
    const d6 = new Date(now.getFullYear(), now.getMonth(), 20);

    await prisma.expense.createMany({
      data: [
        {
          userId,
          accountId: bankAccount.id,
          categoryId: catMap['Housing & Rent'],
          merchant: 'DLF Apartments Maintenance',
          description: 'Monthly flat rent and maintenance',
          amount: 25000.00,
          date: d1,
          paymentMethod: PaymentMethod.BANK_TRANSFER,
          currency: 'INR',
        },
        {
          userId,
          accountId: bankAccount.id,
          categoryId: catMap['Groceries'],
          merchant: 'Nature Basket Supermarket',
          description: 'Weekly organic groceries & fruits',
          amount: 4850.00,
          date: d2,
          paymentMethod: PaymentMethod.UPI,
          currency: 'INR',
        },
        {
          userId,
          accountId: bankAccount.id,
          categoryId: catMap['Utilities'],
          merchant: 'Torrent Power & Airtel Fiber',
          description: 'Electricity and gigabit broadband',
          amount: 3200.00,
          date: d3,
          paymentMethod: PaymentMethod.UPI,
          currency: 'INR',
        },
        {
          userId,
          accountId: bankAccount.id,
          categoryId: catMap['Dining Out'],
          merchant: 'The Olive Bistro',
          description: 'Weekend dinner with family',
          amount: 2750.00,
          date: d4,
          paymentMethod: PaymentMethod.CREDIT_CARD,
          currency: 'INR',
        },
        {
          userId,
          accountId: bankAccount.id,
          categoryId: catMap['Transportation'],
          merchant: 'Indian Oil Fuel Pump',
          description: 'Car fuel refill',
          amount: 3500.00,
          date: d5,
          paymentMethod: PaymentMethod.UPI,
          currency: 'INR',
        },
        {
          userId,
          accountId: bankAccount.id,
          categoryId: catMap['Groceries'],
          merchant: 'Fresh Produce Market',
          description: 'Vegetables & pantry restocking',
          amount: 3650.00,
          date: d6,
          paymentMethod: PaymentMethod.UPI,
          currency: 'INR',
        },
      ],
    });
    console.log('✅ Expenses seeded');
  }

  // 5. Seed Budgets
  const existingBudgets = await prisma.budget.count({ where: { userId } });
  if (existingBudgets === 0) {
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();

    await prisma.budget.createMany({
      data: [
        {
          userId,
          categoryId: catMap['Groceries'],
          name: 'Groceries Monthly Budget',
          amount: 10000.00,
          month: currentMonth,
          year: currentYear,
          currency: 'INR',
        },
        {
          userId,
          categoryId: catMap['Dining Out'],
          name: 'Dining Out Budget',
          amount: 6000.00,
          month: currentMonth,
          year: currentYear,
          currency: 'INR',
        },
        {
          userId,
          categoryId: catMap['Utilities'],
          name: 'Utilities Budget',
          amount: 4500.00,
          month: currentMonth,
          year: currentYear,
          currency: 'INR',
        },
        {
          userId,
          categoryId: catMap['Transportation'],
          name: 'Fuel & Commute Budget',
          amount: 5000.00,
          month: currentMonth,
          year: currentYear,
          currency: 'INR',
        },
      ],
    });
    console.log('✅ Budgets seeded');
  }

  // 6. Seed Goals
  const existingGoals = await prisma.goal.count({ where: { userId } });
  if (existingGoals === 0) {
    const g1 = await prisma.goal.create({
      data: {
        userId,
        name: 'EMERGENCY FUND',
        category: 'Safety',
        targetAmount: 150000.00,
        targetDate: new Date('2027-03-31'),
        status: GoalStatus.IN_PROGRESS,
      },
    });

    const g2 = await prisma.goal.create({
      data: {
        userId,
        name: 'NEW MACBOOK PRO',
        category: 'Personal',
        targetAmount: 120000.00,
        targetDate: new Date('2027-06-30'),
        status: GoalStatus.IN_PROGRESS,
      },
    });

    const g3 = await prisma.goal.create({
      data: {
        userId,
        name: 'JAPAN VACATION TRIP',
        category: 'Lifestyle',
        targetAmount: 85000.00,
        targetDate: new Date('2027-09-30'),
        status: GoalStatus.IN_PROGRESS,
      },
    });

    // 7. Seed Savings associated with goals
    await prisma.saving.createMany({
      data: [
        {
          userId,
          goalId: g1.id,
          accountId: bankAccount.id,
          name: 'Emergency Fund Auto-Sweep',
          amount: 45000.00,
          date: new Date(),
          type: 'EMERGENCY',
          source: 'SALARY',
          currency: 'INR',
        },
        {
          userId,
          goalId: g1.id,
          accountId: bankAccount.id,
          name: 'Emergency Savings Deposit',
          amount: 27000.00,
          date: new Date(),
          type: 'EMERGENCY',
          source: 'BONUS',
          currency: 'INR',
        },
        {
          userId,
          goalId: g2.id,
          accountId: bankAccount.id,
          name: 'Tech Hardware Reserve',
          amount: 55000.00,
          date: new Date(),
          type: 'PERSONAL',
          source: 'SALARY',
          currency: 'INR',
        },
        {
          userId,
          goalId: g3.id,
          accountId: bankAccount.id,
          name: 'Travel Ticket Savings',
          amount: 32000.00,
          date: new Date(),
          type: 'TRAVEL',
          source: 'SALARY',
          currency: 'INR',
        },
      ],
    });
    console.log('✅ Goals & Savings seeded');
  }

  // 8. Seed Investments
  const existingInvestments = await prisma.investment.count({ where: { userId } });
  if (existingInvestments === 0) {
    await prisma.investment.createMany({
      data: [
        {
          userId,
          accountId: bankAccount.id,
          name: 'UTI Nifty 50 Index Fund',
          symbol: 'NIFTY50',
          type: InvestmentType.MUTUAL_FUND,
          investedAmount: 50000.00,
          currentValue: 58200.00,
          purchasePrice: 100.00,
          currentPrice: 116.40,
          quantity: 500,
          purchaseDate: new Date('2026-01-15'),
        },
        {
          userId,
          accountId: bankAccount.id,
          name: 'Parag Parikh Flexi Cap Fund',
          symbol: 'PPFAS',
          type: InvestmentType.MUTUAL_FUND,
          investedAmount: 40000.00,
          currentValue: 46800.00,
          purchasePrice: 50.00,
          currentPrice: 58.50,
          quantity: 800,
          purchaseDate: new Date('2026-02-10'),
        },
        {
          userId,
          accountId: bankAccount.id,
          name: 'Sovereign Gold Bond (SGB 2026)',
          symbol: 'SGBGOLD',
          type: InvestmentType.GOLD,
          investedAmount: 25000.00,
          currentValue: 28500.00,
          purchasePrice: 6250.00,
          currentPrice: 7125.00,
          quantity: 4,
          purchaseDate: new Date('2026-03-01'),
        },
      ],
    });

    await prisma.portfolioSnapshot.create({
      data: {
        userId,
        totalInvested: 115000.00,
        currentPortfolioValue: 133500.00,
        totalReturns: 18500.00,
        returnPercentage: 16.09,
      },
    });

    await prisma.investmentPlan.create({
      data: {
        userId,
        name: 'Long Term SIP Plan',
        assetType: InvestmentType.MUTUAL_FUND,
        plannedAmount: 10000.00,
        contributionFreq: 'MONTHLY',
        status: 'ACTIVE',
      },
    });
    console.log('✅ Investments & Portfolio seeded');
  }

  console.log(`\n🎉 Data seeding completed successfully for ${email} in PostgreSQL!\n`);
}

seed()
  .catch((e) => {
    console.error('Error seeding data:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
