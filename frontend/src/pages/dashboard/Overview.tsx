import React, { useState, useEffect } from 'react';

// Components
import { DashboardHeader } from '../../components/dashboard-premium/DashboardHeader';
import { KPIGrid } from '../../components/dashboard-premium/KPIGrid';
import { MainGraph } from '../../components/dashboard-premium/MainGraph';
import { SpendingDonut } from '../../components/dashboard-premium/SpendingDonut';
import { FinancialHealth } from '../../components/dashboard-premium/FinancialHealth';
import { AIInsightCard } from '../../components/dashboard-premium/AIInsightCard';
import { SavingsProgress } from '../../components/dashboard-premium/SavingsProgress';
import { InvestmentOverview } from '../../components/dashboard-premium/InvestmentOverview';
import { GoalList } from '../../components/dashboard-premium/GoalList';
import { QuickActions } from '../../components/dashboard-premium/QuickActions';
import { QuickActionPanel, ActionType } from '../../components/dashboard-premium/QuickActionPanel';
import { useDashboard } from '../../context/DashboardContext';
import { apiClient } from '../../api/client';
import { getStoredUser, setStoredUser } from '../../utils/auth';
import { Check } from 'lucide-react';

const Overview: React.FC = () => {
  const [userName, setUserName] = useState(() => getStoredUser()?.name || 'User');
  const [activeAction, setActiveAction] = useState<ActionType>(null);
  const [toastConfig, setToastConfig] = useState<{ message: string; type: 'success' | 'decline' } | null>(null);

  const { refresh, summaryRange, addExpense } = useDashboard();

  useEffect(() => {
    window.scrollTo(0, 0);
    let mounted = true;
    const stored = getStoredUser();
    if (stored?.name) {
      setUserName(stored.name);
    }

    apiClient.get('/auth/me')
      .then((res) => {
        if (mounted && res.data?.user?.name) {
          setUserName(res.data.user.name);
          setStoredUser(res.data.user);
        }
      })
      .catch(() => {
        // Fallback to stored user already initialized
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleActionSuccess = async (data: any, actionType: ActionType) => {
    try {
      if (actionType === 'expense') {
        await addExpense(data);
      } else if (actionType === 'income') {
        await apiClient.post('/incomes', {
          amount: data.amount,
          source: data.source,
          date: data.date,
          description: data.description,
        });
        window.dispatchEvent(new Event('incomeAdded'));
        refresh();
      } else if (actionType === 'goal') {
        await apiClient.post('/goals', {
          name: data.name,
          targetAmount: data.target,
          currentAmount: data.current || 0,
          targetDate: data.date ? `${data.date}-01` : undefined,
          category: data.category || 'Personal',
          priority: data.priority || 'MEDIUM',
        });
        window.dispatchEvent(new Event('goalAdded'));
        refresh();
      } else if (actionType === 'investment') {
        await apiClient.post('/investments/plans', {
          name: data.goal || 'Monthly Investment Plan',
          assetType: 'MUTUAL_FUND',
          plannedAmount: data.amount,
          contributionFreq: 'MONTHLY',
          notes: `Risk: ${data.risk}, Horizon: ${data.horizon} years`,
        });
        window.dispatchEvent(new Event('investmentAdded'));
        refresh();
      }
      setToastConfig({ message: 'Action completed and saved successfully', type: 'success' });
    } catch (err: any) {
      console.error('Failed to save quick action record:', err);
      setToastConfig({ message: err?.response?.data?.message || err?.message || 'Failed to save', type: 'decline' });
    } finally {
      setTimeout(() => setToastConfig(null), 3500);
    }
  };

  const handleAIOptimization = (_type: string) => {
    setToastConfig({ message: 'Insight acknowledged', type: 'success' });
    setTimeout(() => setToastConfig(null), 3500);
  };

  const handleAIDecline = () => {
    setToastConfig({ message: 'Insight dismissed', type: 'decline' });
    setTimeout(() => setToastConfig(null), 3500);
  };

  return (
    <>
      <div className="dashboard-content-grid">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '24px' }}>
          <DashboardHeader userName={userName} summaryRange={summaryRange} />
          <div style={{ paddingTop: '16px' }}>
            <QuickActions onActionClick={(a) => setActiveAction(a as ActionType)} />
          </div>
        </div>
        
        <KPIGrid />

        <div className="dashboard-row-2">
          <MainGraph />
          <SpendingDonut />
        </div>

        <div className="dashboard-row-3">
          <FinancialHealth />
          <AIInsightCard onActionClick={handleAIOptimization} onDeclineClick={handleAIDecline} />
          <SavingsProgress />
        </div>

        <div className="dashboard-row-2">
          <InvestmentOverview />
          <GoalList />
        </div>

      </div>

      <QuickActionPanel 
        isOpen={activeAction !== null} 
        activeAction={activeAction} 
        onClose={() => setActiveAction(null)} 
        onSuccess={handleActionSuccess} 
      />
      {toastConfig && (
        <div className="glass-toast">
          {toastConfig.type === 'success' ? (
            <Check size={18} color="var(--text-positive)" />
          ) : (
            <div style={{ width: '18px', height: '18px', borderRadius: '50%', border: '2px solid var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ width: '10px', height: '2px', backgroundColor: 'var(--text-secondary)' }}></div>
            </div>
          )}
          <span style={{ color: 'var(--text-primary)', fontWeight: 500, fontSize: '0.95rem' }}>{toastConfig.message}</span>
        </div>
      )}
    </>
  );
};

export default Overview;
