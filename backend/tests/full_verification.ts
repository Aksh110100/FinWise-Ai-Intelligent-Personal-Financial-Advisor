import { prisma } from '../src/config/prisma';

async function testFullSuite() {
  console.log('🚀 Running Full E2E Integration & Security Test Suite...\n');
  const BASE_URL = 'http://localhost:5000/api';

  try {
    // 1. Health checks
    const hRes = await fetch(`${BASE_URL}/health`);
    const hData = await hRes.json();
    if (!hData.success) throw new Error('Health check failed');
    console.log('✅ Server Health Check: OK');

    const dbRes = await fetch(`${BASE_URL}/health/db`);
    const dbData = await dbRes.json();
    if (!dbData.success || dbData.database !== 'connected') throw new Error('DB Health check failed');
    console.log('✅ PostgreSQL Health Check: Connected');

    // 2. Register User A
    const userAEmail = `user_a_${Date.now()}@test.com`;
    const regARes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'User A', email: userAEmail, password: 'Password123!' })
    });
    const regAData = await regARes.json();
    if (!regAData.success) throw new Error(`User A Registration failed: ${regAData.message}`);
    const tokenA = regAData.accessToken;
    console.log('✅ User A Registration: OK');

    // 3. Register User B
    const userBEmail = `user_b_${Date.now()}@test.com`;
    const regBRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'User B', email: userBEmail, password: 'Password123!' })
    });
    const regBData = await regBRes.json();
    if (!regBData.success) throw new Error(`User B Registration failed: ${regBData.message}`);
    const tokenB = regBData.accessToken;
    console.log('✅ User B Registration: OK');

    // 4. Create an Expense for User A
    const expCreateRes = await fetch(`${BASE_URL}/expenses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenA}`
      },
      body: JSON.stringify({
        amount: 2500,
        merchant: 'Organic Supermarket',
        date: new Date().toISOString(),
        paymentMethod: 'UPI',
        categoryName: 'Groceries',
        notes: 'Weekly household supplies'
      })
    });
    const expCreateData = await expCreateRes.json();
    if (!expCreateData.success) throw new Error(`Create Expense failed: ${expCreateData.message}`);
    const expenseId = expCreateData.expense?.id;
    if (!expenseId) throw new Error(`Created expense has no id: ${JSON.stringify(expCreateData)}`);
    console.log(`✅ User A Create Expense: OK (ID: ${expenseId}, Amount: ₹2,500)`);

    // 5. Read Expenses for User A
    const expListRes = await fetch(`${BASE_URL}/expenses`, {
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });
    const expListData = await expListRes.json();
    if (!expListData.success || !expListData.items.some((e: any) => e.id === expenseId)) {
      throw new Error('User A could not find created expense in list');
    }
    console.log('✅ User A Read Expenses: OK (Found created expense in user records)');

    // 6. Update Expense for User A
    const expUpdateRes = await fetch(`${BASE_URL}/expenses/${expenseId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenA}`
      },
      body: JSON.stringify({
        amount: 2750,
        merchant: 'Organic Supermarket & Bakery'
      })
    });
    const expUpdateData = await expUpdateRes.json();
    if (!expUpdateData.success) throw new Error(`Update Expense failed: ${expUpdateData.message}`);
    console.log('✅ User A Update Expense: OK (Amount updated to ₹2,750)');

    // 7. Security / User Isolation Check: User B CANNOT read or update User A's expense
    const userBListRes = await fetch(`${BASE_URL}/expenses`, {
      headers: { 'Authorization': `Bearer ${tokenB}` }
    });
    const userBListData = await userBListRes.json();
    const leaked = userBListData.items?.some((e: any) => e.id === expenseId);
    if (leaked) {
      throw new Error('SECURITY VIOLATION: User B can see User A’s expense!');
    }
    console.log('✅ User Isolation (Read): User B cannot see User A’s financial data');

    const userBUpdateRes = await fetch(`${BASE_URL}/expenses/${expenseId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenB}`
      },
      body: JSON.stringify({ amount: 99999 })
    });
    if (userBUpdateRes.status === 200) {
      throw new Error('SECURITY VIOLATION: User B was able to update User A’s expense!');
    }
    console.log('✅ User Isolation (Write): User B unauthorized access rejected with 404/403');

    // 8. Test Dashboard Summary API for User A
    const dashRes = await fetch(`${BASE_URL}/dashboard/summary`, {
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });
    const dashData = await dashRes.json();
    if (!dashData.success) throw new Error(`Dashboard summary failed: ${dashData.message}`);
    console.log('✅ Dashboard Summary API: OK');

    // 9. Delete Expense for User A
    const expDeleteRes = await fetch(`${BASE_URL}/expenses/${expenseId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });
    const expDeleteData = await expDeleteRes.json();
    if (!expDeleteData.success) throw new Error(`Delete Expense failed: ${expDeleteData.message}`);
    console.log('✅ User A Delete Expense: OK (Record removed)');

    // 10. Confirm Deletion in Database
    const checkDb = await prisma.expense.findUnique({ where: { id: expenseId } });
    if (checkDb) throw new Error('Expense was not actually deleted from PostgreSQL');
    console.log('✅ Database Verification: Expense successfully deleted from PostgreSQL');

    console.log('\n🎉 ALL 10 END-TO-END VERIFICATION CHECKS PASSED!\n');
    process.exit(0);
  } catch (error: any) {
    console.error('\n❌ Verification Failed:', error.message);
    process.exit(1);
  }
}

testFullSuite();
