import React, { useState, useMemo, useEffect } from 'react';
import { useDelayedUnmount } from '../../hooks/useDelayedUnmount';
import { createPortal } from 'react-dom';
import {
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
} from 'recharts';
import {
  Target,
  Plus,
  Shield,
  Laptop,
  Plane,
  Home,
  Car,
  Star,
  MoreHorizontal,
  X,
  ArrowRight,
  Sparkles,
  TrendingUp,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { useGoals, GoalContribution } from '../../hooks/useGoals';
import { useDashboard } from '../../context/DashboardContext';
import '../../styles/goals.css';

export type GoalPriority = 'HIGH' | 'MEDIUM' | 'LOW';
export type GoalDisplayStatus = 'ON TRACK' | 'AT RISK' | 'COMPLETED';

export interface LiveGoal {
  id: string;
  name: string;
  category: string;
  currentAmount: number;
  targetAmount: number;
  monthlyContribution: number;
  requiredMonthly: number;
  targetDate: string; // YYYY-MM
  priority: GoalPriority;
  status: GoalDisplayStatus;
  rawStatus: string;
  contributions: GoalContribution[];
  createdAt?: string;
}

const CATEGORIES = [
  'Vehicle',
  'Personal',
  'Emergency',
  'Travel',
  'Electronics',
  'Home',
  'Education',
  'Other',
];

// --- Helpers ---
function getMonthsUntilTarget(targetDateStr: string): number {
  const now = new Date();
  const [y, m] = (targetDateStr || '').split('-').map(Number);
  if (!y || !m) return 12;
  const diff = (y - now.getFullYear()) * 12 + (m - (now.getMonth() + 1));
  return diff;
}

function calculateMonthsRemaining(current: number, target: number, monthly: number) {
  if (current >= target) return 0;
  if (monthly <= 0) return -1;
  return Math.ceil((target - current) / monthly);
}

function getEstimatedDate(monthsRemaining: number) {
  if (monthsRemaining === 0) return 'ACHIEVED';
  if (monthsRemaining === -1) return 'NEVER';
  const d = new Date();
  d.setMonth(d.getMonth() + monthsRemaining);
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }).toUpperCase();
}

function formatTargetMonth(targetDateStr: string) {
  if (!targetDateStr) return 'TBD';
  const parts = targetDateStr.split('-').map(Number);
  if (parts.length >= 2 && parts[0] && parts[1]) {
    const d = new Date(Date.UTC(parts[0], parts[1] - 1, 1));
    return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  }
  const d = new Date(targetDateStr);
  return isNaN(d.getTime()) ? targetDateStr : d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function getIconForCategory(category: string) {
  const c = (category || '').toLowerCase();
  if (c.includes('emerg') || c.includes('safe')) return <Shield size={20} />;
  if (c.includes('vehic') || c.includes('car') || c.includes('bike')) return <Car size={20} />;
  if (c.includes('electr') || c.includes('phone') || c.includes('laptop')) return <Smartphone size={20} />;
  if (c.includes('travel') || c.includes('life') || c.includes('vacat')) return <Plane size={20} />;
  if (c.includes('home') || c.includes('house') || c.includes('major')) return <Home size={20} />;
  if (c.includes('educ')) return <Star size={20} />;
  if (c.includes('personal')) return <Laptop size={20} />;
  return <Target size={20} />;
}

const formatCurrency = (amount: number) => `₹${Math.round(amount).toLocaleString('en-IN')}`;

// --- Custom Chart Tooltip ---
const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div
        style={{
          background: 'rgba(15,15,15,0.95)',
          border: '1px solid rgba(212, 175, 55, 0.25)',
          padding: '14px 16px',
          borderRadius: '8px',
          backdropFilter: 'blur(10px)',
        }}
      >
        <p style={{ margin: '0 0 10px 0', fontSize: '0.75rem', color: 'var(--text-secondary)', letterSpacing: '0.1em' }}>
          {String(data.month).toUpperCase()}
        </p>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '24px', marginBottom: '6px' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>PLANNED</span>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)', fontFamily: 'var(--font-primary)' }}>
            {formatCurrency(data.planned)}
          </span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '24px' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--accent-gold)' }}>ACTUAL</span>
          <span style={{ fontSize: '0.85rem', color: 'var(--accent-gold)', fontFamily: 'var(--font-primary)' }}>
            {formatCurrency(data.actual)}
          </span>
        </div>
      </div>
    );
  }
  return null;
};

// --- Main Component ---
export default function Goals() {
  const {
    goals: apiGoals,
    loading,
    error: apiError,
    addGoal,
    updateGoal,
    addContribution: apiAddContribution,
    deleteGoal: apiDeleteGoal,
    fetchGoals,
  } = useGoals();
  const { refresh: refreshDashboard } = useDashboard();

  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'ON TRACK' | 'AT RISK' | 'COMPLETED'>('ALL');
  const [sortBy, setSortBy] = useState<'Target Date' | 'Progress' | 'Target Amount' | 'Priority'>('Target Date');

  const [activeModal, setActiveModal] = useState<'create' | 'edit' | 'contribution' | 'delete' | null>(null);
  const [activePanel, setActivePanel] = useState<'details' | 'optimize' | null>(null);
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [simGoalId, setSimGoalId] = useState<string>('');
  const [inlineSimMonthly, setInlineSimMonthly] = useState<number>(5000);
  const [optimizing, setOptimizing] = useState(false);

  const [isClosing, setIsClosing] = useState(false);
  const [successType, setSuccessType] = useState<string | null>(null);

  // Close 3-dot card menu on outside click
  useEffect(() => {
    const handleDocClick = (e: MouseEvent) => {
      if (!(e.target as Element).closest('.goal-menu-container')) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('click', handleDocClick);
    return () => document.removeEventListener('click', handleDocClick);
  }, []);

  // Map live backend goals with computed requiredMonthly and ON TRACK / AT RISK / COMPLETED status
  const goals: LiveGoal[] = useMemo(() => {
    return (apiGoals || []).map((g: any) => {
      const targetAmount = Number(g.targetAmount || 0);
      const currentAmount = Number(g.savedAmount ?? g.currentAmount ?? 0);
      const remaining = Math.max(0, targetAmount - currentAmount);
      const targetDate = g.targetDate
        ? new Date(g.targetDate).toISOString().substring(0, 7)
        : new Date(new Date().setMonth(new Date().getMonth() + 12)).toISOString().substring(0, 7);

      const monthsLeft = getMonthsUntilTarget(targetDate);
      const isCompleted = g.status === 'COMPLETED' || (targetAmount > 0 && currentAmount >= targetAmount);
      const requiredMonthly = isCompleted ? 0 : Math.ceil(remaining / Math.max(1, monthsLeft));
      const configuredMonthly = g.monthlyContribution != null && Number(g.monthlyContribution) > 0
        ? Number(g.monthlyContribution)
        : requiredMonthly;

      let displayStatus: GoalDisplayStatus = 'ON TRACK';
      if (isCompleted) {
        displayStatus = 'COMPLETED';
      } else if (monthsLeft < 0 || (g.monthlyContribution != null && Number(g.monthlyContribution) > 0 && Number(g.monthlyContribution) < requiredMonthly * 0.9)) {
        displayStatus = 'AT RISK';
      }

      const rawPrio = String(g.priority || 'MEDIUM').toUpperCase();
      const priority: GoalPriority = rawPrio === 'HIGH' || rawPrio === 'LOW' ? rawPrio : 'MEDIUM';

      return {
        id: g.id,
        name: g.name,
        category: g.category || 'Personal',
        currentAmount,
        targetAmount,
        monthlyContribution: configuredMonthly,
        requiredMonthly,
        targetDate,
        priority,
        status: displayStatus,
        rawStatus: g.status || 'ACTIVE',
        contributions: Array.isArray(g.contributions) ? g.contributions : [],
        createdAt: g.createdAt,
      };
    });
  }, [apiGoals]);

  // Keep inline simulator synced to first active goal
  useEffect(() => {
    const active = goals.filter((g) => g.status !== 'COMPLETED');
    if (active.length > 0 && (!simGoalId || !active.some((g) => g.id === simGoalId))) {
      setSimGoalId(active[0].id);
      setInlineSimMonthly(active[0].monthlyContribution || 5000);
    }
  }, [goals, simGoalId]);

  const inlineSimGoal = goals.find((g) => g.id === simGoalId) || goals.find((g) => g.status !== 'COMPLETED') || null;

  const closePanel = () => {
    setIsClosing(true);
    setTimeout(() => {
      setActivePanel(null);
      setIsClosing(false);
      setSuccessType(null);
    }, 350);
  };

  // Summary metrics
  const selectedGoal = goals.find((g) => g.id === selectedGoalId) || null;
  const totalSaved = goals.reduce((sum, g) => sum + g.currentAmount, 0);
  const totalTarget = goals.reduce((sum, g) => sum + g.targetAmount, 0);
  const overallProgress = totalTarget > 0 ? Math.min(100, (totalSaved / totalTarget) * 100) : 0;

  const activeGoalsCount = goals.filter((g) => g.status !== 'COMPLETED').length;
  const completedGoalsCount = goals.filter((g) => g.status === 'COMPLETED').length;
  const onTrackCount = goals.filter((g) => g.status === 'ON TRACK').length;

  // Live Goal Progress Chart Data (last 6 months cumulative contributions vs planned pace)
  const progressChartData = useMemo(() => {
    const now = new Date();
    const months: { key: string; label: string; endTs: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const monthEnd = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 23, 59, 59, 999));
      months.push({
        key: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`,
        label: d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }),
        endTs: monthEnd.getTime(),
      });
    }

    const allContribs = goals.flatMap((g) =>
      g.contributions.map((c) => ({
        amount: Number(c.amount || 0),
        ts: new Date(c.date).getTime(),
      }))
    );

    const totalContribsSum = allContribs.reduce((s, c) => s + c.amount, 0);
    // Account for any initial currentAmount on older goals without Saving rows
    const baselineOffset = Math.max(0, totalSaved - totalContribsSum);

    return months.map((m, idx) => {
      const contribUpToMonth = allContribs
        .filter((c) => !isNaN(c.ts) && c.ts <= m.endTs)
        .reduce((s, c) => s + c.amount, 0);

      const actual = idx === months.length - 1
        ? totalSaved
        : Math.min(totalSaved, baselineOffset + contribUpToMonth);

      const planned = totalTarget > 0
        ? Math.round((totalTarget * ((idx + 1) / months.length)) * 0.65)
        : 0;

      return {
        month: m.label,
        actual: Math.round(actual),
        planned,
      };
    });
  }, [goals, totalSaved, totalTarget]);

  // Live AI Insights derived from real goals
  const liveInsight = useMemo(() => {
    if (goals.length === 0) {
      return {
        title: 'FINWISE AI INSIGHTS',
        message: 'Create your first financial goal to unlock personalized pacing analysis, shortfall alerts, and timeline optimization.',
        badge: 'LIVE ANALYSIS',
      };
    }

    const atRiskGoals = goals.filter((g) => g.status === 'AT RISK');
    if (atRiskGoals.length > 0) {
      const topRisk = [...atRiskGoals].sort((a, b) => (b.requiredMonthly - b.monthlyContribution) - (a.requiredMonthly - a.monthlyContribution))[0];
      const shortfall = Math.max(0, topRisk.requiredMonthly - topRisk.monthlyContribution);
      return {
        title: 'FINWISE AI NOTICED',
        message: `Your "${topRisk.name}" goal is currently AT RISK. Increasing your monthly savings by ${formatCurrency(shortfall || topRisk.requiredMonthly)}/mo (to ${formatCurrency(topRisk.requiredMonthly)}/mo) puts you back on schedule for ${formatTargetMonth(topRisk.targetDate)}.`,
        badge: 'LIVE TRACKING',
      };
    }

    const active = goals.filter((g) => g.status !== 'COMPLETED');
    if (active.length === 0) {
      return {
        title: 'ALL GOALS ACHIEVED',
        message: `Outstanding discipline — all ${completedGoalsCount} financial ${completedGoalsCount === 1 ? 'goal is' : 'goals are'} 100% funded (${formatCurrency(totalSaved)} saved). Consider setting your next wealth milestone.`,
        badge: 'LIVE TRACKING',
      };
    }

    const closest = [...active].sort((a, b) => (b.currentAmount / b.targetAmount) - (a.currentAmount / a.targetAmount))[0];
    const pct = closest.targetAmount > 0 ? ((closest.currentAmount / closest.targetAmount) * 100).toFixed(1) : '0';
    return {
      title: 'FINWISE AI NOTICED',
      message: `All ${active.length} active ${active.length === 1 ? 'goal is' : 'goals are'} ON TRACK. "${closest.name}" is closest to completion at ${pct}% (${formatCurrency(Math.max(0, closest.targetAmount - closest.currentAmount))} remaining).`,
      badge: 'LIVE TRACKING',
    };
  }, [goals, completedGoalsCount, totalSaved]);

  // Filtering & Sorting
  const filteredGoals = useMemo(() => {
    let filtered = goals;
    if (filter === 'ACTIVE') filtered = goals.filter((g) => g.status !== 'COMPLETED');
    if (filter === 'ON TRACK') filtered = goals.filter((g) => g.status === 'ON TRACK');
    if (filter === 'AT RISK') filtered = goals.filter((g) => g.status === 'AT RISK');
    if (filter === 'COMPLETED') filtered = goals.filter((g) => g.status === 'COMPLETED');

    return [...filtered].sort((a, b) => {
      if (sortBy === 'Target Date') return new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime();
      if (sortBy === 'Progress') {
        const pA = a.targetAmount > 0 ? a.currentAmount / a.targetAmount : 0;
        const pB = b.targetAmount > 0 ? b.currentAmount / b.targetAmount : 0;
        return pB - pA;
      }
      if (sortBy === 'Target Amount') return b.targetAmount - a.targetAmount;
      if (sortBy === 'Priority') {
        const pScore: Record<string, number> = { HIGH: 3, MEDIUM: 2, LOW: 1 };
        return (pScore[b.priority] || 1) - (pScore[a.priority] || 1);
      }
      return 0;
    });
  }, [goals, filter, sortBy]);

  // Handlers
  const handleAction = (goalId: string, action: 'edit' | 'contribution' | 'details' | 'delete') => {
    setSelectedGoalId(goalId);
    setOpenMenuId(null);
    if (action === 'details') {
      setActivePanel('details');
    } else {
      setActiveModal(action);
    }
  };

  const handleOpenContribution = (preferredGoalId?: string) => {
    if (preferredGoalId) {
      setSelectedGoalId(preferredGoalId);
    } else {
      const firstActive = goals.find((g) => g.status !== 'COMPLETED') || goals[0];
      setSelectedGoalId(firstActive ? firstActive.id : null);
    }
    setActiveModal('contribution');
  };

  const deleteGoal = async () => {
    if (!selectedGoalId) return;
    await apiDeleteGoal(selectedGoalId);
    refreshDashboard();
    setActiveModal(null);
    setSelectedGoalId(null);
  };

  const saveGoal = async (formValues: {
    name: string;
    category: string;
    priority: GoalPriority;
    targetAmount: number;
    currentAmount: number;
    monthlyContribution?: number;
    targetDate: string;
  }) => {
    const isCompleted = formValues.currentAmount >= formValues.targetAmount;
    const payload = {
      name: formValues.name,
      category: formValues.category,
      priority: formValues.priority,
      targetAmount: formValues.targetAmount,
      currentAmount: formValues.currentAmount,
      monthlyContribution: formValues.monthlyContribution ?? null,
      targetDate: formValues.targetDate ? `${formValues.targetDate}-01` : undefined,
      status: isCompleted ? 'COMPLETED' : 'ACTIVE',
    };

    if (selectedGoalId && activeModal === 'edit') {
      await updateGoal(selectedGoalId, payload);
    } else {
      await addGoal(payload);
    }
    refreshDashboard();
    setActiveModal(null);
  };

  const handleAddContributionSubmit = async (payload: {
    goalId: string;
    amount: number;
    date: string;
    note?: string;
  }) => {
    await apiAddContribution(payload.goalId, {
      amount: payload.amount,
      date: payload.date,
      note: payload.note,
    });
    refreshDashboard();
    setActiveModal(null);
  };

  const applyOptimization = async () => {
    try {
      setOptimizing(true);
      const active = goals.filter((g) => g.status !== 'COMPLETED');
      await Promise.all(
        active.map((g) =>
          updateGoal(g.id, {
            monthlyContribution: Math.max(g.requiredMonthly, g.monthlyContribution),
          })
        )
      );
      refreshDashboard();
      setSuccessType('optimize');
      setTimeout(() => closePanel(), 1500);
    } finally {
      setOptimizing(false);
    }
  };

  return (
    <div className="goals-container page-transition-wrapper entering">
      <div className="goals-glow-bg" />

      {/* Header */}
      <header className="dashboard-header goals-animate-fade-up" style={{ flexDirection: 'column', gap: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'flex-end', flexWrap: 'wrap', gap: '24px' }}>
          <div style={{ flex: '1 1 300px', minWidth: 0 }}>
            <h1 className="header-title">GOALS</h1>
            <p className="header-subtext" style={{ letterSpacing: '0.05em' }}>Turn your plans into progress.</p>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '8px' }}>
              Set financial goals, track every milestone, and see what it will take to reach them.
            </p>
          </div>
          <button
            className="dashboard-quick-btn"
            onClick={() => { setSelectedGoalId(null); setActiveModal('create'); }}
            style={{ background: 'var(--text-primary)', color: '#000', border: 'none' }}
          >
            <Plus size={16} />
            <span>CREATE GOAL</span>
          </button>
        </div>

        <div style={{ display: 'flex', gap: '24px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-primary)' }}>{activeGoalsCount}</strong> ACTIVE GOALS
          </div>
          <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'rgba(255,255,255,0.2)' }} />
          <div style={{ fontSize: '0.875rem', color: 'var(--accent-gold)' }}>
            <strong style={{ fontFamily: 'var(--font-primary)' }}>{formatCurrency(totalSaved)}</strong> SAVED
          </div>
          <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'rgba(255,255,255,0.2)' }} />
          <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-primary)' }}>{formatCurrency(Math.max(0, totalTarget - totalSaved))}</strong> REMAINING
          </div>
        </div>
      </header>

      {/* Quick Actions */}
      <div className="goals-animate-fade-up delay-100" style={{ width: '100%', boxSizing: 'border-box', marginBottom: '8px' }}>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          <button className="dashboard-quick-btn" onClick={() => { setSelectedGoalId(null); setActiveModal('create'); }}>
            <Plus size={16} /> <span>CREATE GOAL</span>
          </button>
          <button
            className="dashboard-quick-btn"
            onClick={() => handleOpenContribution()}
          >
            <Target size={16} /> <span>ADD CONTRIBUTION</span>
          </button>
          <button className="dashboard-quick-btn" onClick={() => setActivePanel('optimize')}>
            <Sparkles size={16} /> <span>OPTIMIZE GOALS</span>
          </button>
          <button
            className="dashboard-quick-btn"
            onClick={() => {
              document.getElementById('goals-timeline-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            <TrendingUp size={16} /> <span>VIEW TIMELINE</span>
          </button>
        </div>
      </div>

      {apiError && (
        <div style={{ padding: '12px 16px', borderRadius: '10px', background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444' }}>
          {apiError}
        </div>
      )}

      {/* Summary Panel */}
      <div className="glass-card goals-animate-fade-up delay-100" style={{ padding: '24px', width: '100%', boxSizing: 'border-box' }}>
        <h3 style={{ fontFamily: 'var(--font-secondary)', fontSize: '0.75rem', color: 'var(--text-secondary)', letterSpacing: '0.1em', marginBottom: '16px' }}>YOUR FINANCIAL GOALS</h3>
        <div className="goals-summary-grid">
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>TOTAL GOALS</div>
            <div style={{ fontFamily: 'var(--font-primary)', fontSize: '1.5rem', color: 'var(--text-primary)' }}>{goals.length}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>ACTIVE</div>
            <div style={{ fontFamily: 'var(--font-primary)', fontSize: '1.5rem', color: 'var(--text-primary)' }}>{activeGoalsCount}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>COMPLETED</div>
            <div style={{ fontFamily: 'var(--font-primary)', fontSize: '1.5rem', color: 'var(--text-positive)' }}>{completedGoalsCount}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>ON TRACK</div>
            <div style={{ fontFamily: 'var(--font-primary)', fontSize: '1.5rem', color: 'var(--accent-gold)' }}>{onTrackCount}</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="goals-animate-fade-up delay-200" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', boxSizing: 'border-box', flexWrap: 'wrap', gap: '16px' }}>
        <div className="goals-filter-bar">
          {(['ALL', 'ACTIVE', 'ON TRACK', 'AT RISK', 'COMPLETED'] as const).map((f) => (
            <button
              key={f}
              className={`goals-filter-btn ${filter === f ? 'active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-secondary)', letterSpacing: '0.05em' }}>SORT BY</span>
          <select
            className="goals-select"
            style={{ padding: '6px 32px 6px 12px', fontSize: '0.75rem', background: '#111317' }}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
          >
            <option value="Target Date">Target Date</option>
            <option value="Progress">Progress</option>
            <option value="Target Amount">Target Amount</option>
            <option value="Priority">Priority</option>
          </select>
        </div>
      </div>

      {/* Goals Grid */}
      {loading && goals.length === 0 ? (
        <div className="glass-card" style={{ padding: '48px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          Loading goals...
        </div>
      ) : (
        <div className="goals-grid goals-animate-fade-up delay-300" style={{ width: '100%', boxSizing: 'border-box' }}>
          {filteredGoals.map((goal) => {
            const progressPct = goal.targetAmount > 0 ? Math.min(100, (goal.currentAmount / goal.targetAmount) * 100) : 0;
            const isCompleted = goal.status === 'COMPLETED';
            const isAtRisk = goal.status === 'AT RISK';

            return (
              <div key={goal.id} className="goal-card">
                <div className="goal-card-header">
                  <div className="goal-icon-wrapper">
                    {getIconForCategory(goal.category)}
                  </div>
                  <div className="goal-menu-container" style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span
                      style={{
                        fontSize: '0.6rem',
                        letterSpacing: '0.08em',
                        padding: '3px 7px',
                        borderRadius: '4px',
                        border: '1px solid rgba(255,255,255,0.08)',
                        color: goal.priority === 'HIGH' ? '#f59e0b' : 'var(--text-secondary)',
                      }}
                    >
                      {goal.priority}
                    </span>
                    <button
                      className="goal-menu-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenMenuId(openMenuId === goal.id ? null : goal.id);
                      }}
                      aria-label="Goal actions"
                    >
                      <MoreHorizontal size={16} />
                    </button>
                    {openMenuId === goal.id && (
                      <div className="goal-dropdown-menu" style={{ top: '32px', right: 0 }}>
                        <button className="goal-dropdown-item" onClick={() => handleAction(goal.id, 'edit')}>EDIT GOAL</button>
                        {!isCompleted && (
                          <button className="goal-dropdown-item" onClick={() => handleAction(goal.id, 'contribution')}>
                            ADD CONTRIBUTION
                          </button>
                        )}
                        <button className="goal-dropdown-item" onClick={() => handleAction(goal.id, 'details')}>VIEW DETAILS & HISTORY</button>
                        <button className="goal-dropdown-item danger" onClick={() => handleAction(goal.id, 'delete')}>DELETE GOAL</button>
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ marginBottom: '8px' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '4px' }}>
                    {goal.category}
                  </div>
                  <h4 style={{ fontFamily: 'var(--font-primary)', fontSize: '1.125rem', margin: 0, color: 'var(--text-primary)' }}>
                    {goal.name}
                  </h4>
                </div>

                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                  Target: {formatTargetMonth(goal.targetDate)}
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
                  <div style={{ fontFamily: 'var(--font-primary)', fontSize: '1.25rem', color: 'var(--text-primary)' }}>
                    {formatCurrency(goal.currentAmount)}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    of {formatCurrency(goal.targetAmount)}
                  </div>
                </div>

                <div className="goal-progress-container">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.75rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Progress</span>
                    <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-primary)' }}>{progressPct.toFixed(1)}%</span>
                  </div>
                  <div className="goal-progress-track">
                    <div
                      className={`goal-progress-fill ${isCompleted ? 'completed' : isAtRisk ? 'at-risk' : ''}`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', gap: '8px' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    {isCompleted ? 'Target reached' : `${formatCurrency(goal.requiredMonthly)} / month`}
                  </div>
                  <div
                    style={{
                      fontSize: '0.65rem',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      letterSpacing: '0.05em',
                      background: isCompleted
                        ? 'rgba(46, 204, 113, 0.12)'
                        : isAtRisk
                          ? 'rgba(245, 158, 11, 0.12)'
                          : 'rgba(201, 164, 108, 0.12)',
                      color: isCompleted ? 'var(--text-positive)' : isAtRisk ? '#f59e0b' : 'var(--accent-gold)',
                    }}
                  >
                    {goal.status}
                  </div>
                </div>

                {!isCompleted && (
                  <button
                    onClick={() => handleOpenContribution(goal.id)}
                    style={{
                      marginTop: '16px',
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      background: 'rgba(201, 164, 108, 0.08)',
                      border: '1px solid rgba(201, 164, 108, 0.25)',
                      color: 'var(--accent-gold)',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      letterSpacing: '0.08em',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                    }}
                  >
                    <Wallet size={13} /> + ADD FUNDS
                  </button>
                )}
              </div>
            );
          })}

          {filteredGoals.length === 0 && (
            <div style={{ gridColumn: '1 / -1', padding: '48px', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.05)', width: '100%', boxSizing: 'border-box' }}>
              <Target size={32} style={{ color: 'var(--text-secondary)', margin: '0 auto 16px', opacity: 0.5 }} />
              <h3 style={{ fontFamily: 'var(--font-primary)', fontSize: '1.25rem', marginBottom: '8px' }}>NO GOALS FOUND</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '24px' }}>Try another filter or create a new financial goal.</p>
              <button className="goals-primary-btn" onClick={() => { setSelectedGoalId(null); setActiveModal('create'); }}>CREATE GOAL</button>
            </div>
          )}
        </div>
      )}

      {/* Overall Progress + Analytics Grid */}
      <div className="goals-analytics-grid goals-animate-fade-up delay-300">
        {/* Goal Progress Area Chart */}
        <div className="glass-card" style={{ padding: '24px', width: '100%', boxSizing: 'border-box' }}>
          <h3 style={{ fontFamily: 'var(--font-secondary)', fontSize: '0.75rem', color: 'var(--text-secondary)', letterSpacing: '0.1em', marginBottom: '24px' }}>GOAL PROGRESS</h3>
          <div style={{ height: '220px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={progressChartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#D4AF37" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorPlanned" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ffffff" stopOpacity={0.12} />
                    <stop offset="95%" stopColor="#ffffff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#8A8A8A' }} dy={8} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#8A8A8A' }}
                  width={62}
                  tickFormatter={(val) => `₹${Math.round(val).toLocaleString('en-IN')}`}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(212,175,55,0.35)', strokeWidth: 1, strokeDasharray: '4 4' }} />
                <Area type="monotone" dataKey="planned" stroke="rgba(255,255,255,0.28)" strokeWidth={2} fillOpacity={1} fill="url(#colorPlanned)" />
                <Area type="monotone" dataKey="actual" stroke="#D4AF37" strokeWidth={2.5} fillOpacity={1} fill="url(#colorActual)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Overall Progress Donut */}
        <div className="glass-card" style={{ padding: '32px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', width: '100%', boxSizing: 'border-box' }}>
          <h3 style={{ fontFamily: 'var(--font-secondary)', fontSize: '0.75rem', color: 'var(--text-secondary)', letterSpacing: '0.1em', marginBottom: '24px', alignSelf: 'flex-start' }}>OVERALL PROGRESS</h3>

          <div style={{ position: 'relative', width: '180px', height: '180px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg viewBox="0 0 200 200" style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}>
              <circle cx="100" cy="100" r="90" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="12" />
              <circle
                cx="100"
                cy="100"
                r="90"
                fill="none"
                stroke="var(--accent-gold)"
                strokeWidth="12"
                strokeDasharray={`${(overallProgress / 100) * (2 * Math.PI * 90)} ${2 * Math.PI * 90}`}
                style={{ transition: 'stroke-dasharray 0.8s ease' }}
              />
            </svg>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--font-primary)', fontSize: '2rem', color: 'var(--text-primary)' }}>{overallProgress.toFixed(1)}%</span>
              <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', letterSpacing: '0.1em' }}>ACHIEVED</span>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginTop: '32px', padding: '0 16px', boxSizing: 'border-box' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>TOTAL SAVED</div>
              <div style={{ fontFamily: 'var(--font-primary)', fontSize: '1.125rem', color: 'var(--accent-gold)' }}>{formatCurrency(totalSaved)}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>TOTAL TARGET</div>
              <div style={{ fontFamily: 'var(--font-primary)', fontSize: '1.125rem', color: 'var(--text-primary)' }}>{formatCurrency(totalTarget)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Goal Timeline */}
      <div id="goals-timeline-section" className="glass-card goals-animate-fade-up delay-400" style={{ padding: '24px', width: '100%', boxSizing: 'border-box', overflow: 'hidden' }}>
        <h3 style={{ fontFamily: 'var(--font-secondary)', fontSize: '0.75rem', color: 'var(--text-secondary)', letterSpacing: '0.1em', marginBottom: '24px' }}>YOUR GOAL TIMELINE</h3>
        {goals.length === 0 ? (
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>No goals scheduled yet.</div>
        ) : (
          <div className="goals-timeline">
            {[...goals]
              .sort((a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime())
              .map((goal) => {
                const isCompleted = goal.status === 'COMPLETED';
                const isAtRisk = goal.status === 'AT RISK';
                return (
                  <div key={`timeline-${goal.id}`} className="timeline-event">
                    <div className={`timeline-dot ${isCompleted ? 'completed' : isAtRisk ? 'at-risk' : 'upcoming'}`} />
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px', textTransform: 'uppercase' }}>
                      {formatTargetMonth(goal.targetDate)}
                    </div>
                    <div style={{ fontFamily: 'var(--font-primary)', color: 'var(--text-primary)', marginBottom: '4px' }}>{goal.name}</div>
                    <div style={{ fontSize: '0.65rem', color: isCompleted ? 'var(--text-positive)' : isAtRisk ? '#f59e0b' : 'var(--accent-gold)', letterSpacing: '0.05em' }}>
                      {goal.status}
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* Interactive What-If Simulator */}
      <div className="glass-card goals-animate-fade-up delay-400" style={{ padding: '24px', width: '100%', boxSizing: 'border-box' }}>
        <h3 style={{ fontFamily: 'var(--font-secondary)', fontSize: '0.75rem', color: 'var(--text-secondary)', letterSpacing: '0.1em', marginBottom: '24px' }}>WHAT-IF SIMULATOR</h3>
        <div className="goals-simulator-grid">
          <div>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Select any active goal and adjust your monthly contribution to preview your completion date.
            </p>
            {inlineSimGoal && (
              <div style={{ marginBottom: '16px' }}>
                <select
                  className="goals-select"
                  value={inlineSimGoal.id}
                  onChange={(e) => {
                    const g = goals.find((item) => item.id === e.target.value);
                    setSimGoalId(e.target.value);
                    if (g) setInlineSimMonthly(g.monthlyContribution || 5000);
                  }}
                  style={{ width: '100%', background: '#111317', marginBottom: '12px' }}
                >
                  {goals
                    .filter((g) => g.status !== 'COMPLETED')
                    .map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} ({formatCurrency(g.currentAmount)} / {formatCurrency(g.targetAmount)})
                      </option>
                    ))}
                </select>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '0.8rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Monthly Contribution</span>
                  <span style={{ color: 'var(--accent-gold)', fontFamily: 'var(--font-primary)' }}>
                    {formatCurrency(inlineSimMonthly)}/mo
                  </span>
                </div>
                <input
                  type="range"
                  className="goals-slider"
                  min={500}
                  max={Math.max(50000, inlineSimGoal.targetAmount)}
                  step={500}
                  value={inlineSimMonthly}
                  onChange={(e) => setInlineSimMonthly(Number(e.target.value))}
                />
              </div>
            )}
            <button className="goals-quick-btn" onClick={() => setActivePanel('optimize')} style={{ padding: '0 16px', display: 'inline-flex', width: 'auto' }}>
              OPEN SIMULATOR <ArrowRight size={14} style={{ display: 'inline', marginLeft: '4px' }} />
            </button>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '12px' }}>
            {inlineSimGoal ? (
              <>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', letterSpacing: '0.08em' }}>
                  SIMULATED COMPLETION FOR {inlineSimGoal.name.toUpperCase()}
                </div>
                <div style={{ fontFamily: 'var(--font-primary)', fontSize: '1.75rem', color: 'var(--accent-gold)' }}>
                  {getEstimatedDate(calculateMonthsRemaining(inlineSimGoal.currentAmount, inlineSimGoal.targetAmount, inlineSimMonthly))}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {(() => {
                    const estMonths = calculateMonthsRemaining(inlineSimGoal.currentAmount, inlineSimGoal.targetAmount, inlineSimMonthly);
                    if (estMonths <= 0) return 'Goal already reached!';
                    return `${estMonths} ${estMonths === 1 ? 'month' : 'months'} at ${formatCurrency(inlineSimMonthly)}/mo`;
                  })()}
                </div>
              </>
            ) : (
              <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
                Add an active goal to simulate timelines.
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Live AI Insight */}
      <div className="glass-card goals-animate-fade-up delay-400" style={{ padding: '24px', border: '1px solid rgba(201, 164, 108, 0.2)', background: 'linear-gradient(135deg, rgba(201, 164, 108, 0.05) 0%, rgba(10,10,10,0.45) 100%)', width: '100%', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
          <Sparkles size={16} color="var(--accent-gold)" />
          <h3 style={{ fontFamily: 'var(--font-secondary)', fontSize: '0.75rem', color: 'var(--accent-gold)', letterSpacing: '0.1em' }}>{liveInsight.title}</h3>
        </div>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-primary)', lineHeight: 1.5, marginBottom: '24px' }}>
          {liveInsight.message}
        </p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <button
            className="goals-quick-btn"
            style={{ padding: '0 16px', width: 'auto' }}
            onClick={() => setActivePanel('optimize')}
          >
            OPTIMIZE GOALS <ArrowRight size={14} style={{ display: 'inline', marginLeft: '4px', verticalAlign: 'middle' }} />
          </button>
          <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', letterSpacing: '0.1em' }}>{liveInsight.badge}</span>
        </div>
      </div>

      {/* Goal Priority */}
      <div className="glass-card goals-animate-fade-up delay-400" style={{ padding: '24px', width: '100%', boxSizing: 'border-box' }}>
        <h3 style={{ fontFamily: 'var(--font-secondary)', fontSize: '0.75rem', color: 'var(--text-secondary)', letterSpacing: '0.1em', marginBottom: '24px' }}>GOAL PRIORITY</h3>
        {goals.length === 0 ? (
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>No goals to prioritize yet.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {(['HIGH', 'MEDIUM', 'LOW'] as GoalPriority[]).map((prio) => {
              const priorityGoals = goals.filter((g) => g.priority === prio);
              if (priorityGoals.length === 0) return null;
              return (
                <div key={prio}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                    {prio}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {priorityGoals.map((g) => (
                      <div key={`prio-${g.id}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.875rem', color: 'var(--text-primary)' }}>{g.name}</span>
                        <span style={{ fontSize: '0.75rem', color: g.status === 'COMPLETED' ? 'var(--text-positive)' : g.status === 'AT RISK' ? '#f59e0b' : 'var(--accent-gold)' }}>
                          {g.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Completed Goals */}
      {(filter === 'ALL' || filter === 'COMPLETED') && completedGoalsCount > 0 && (
        <div className="goals-animate-fade-up delay-400" style={{ marginTop: '16px', width: '100%', boxSizing: 'border-box' }}>
          <h3 style={{ fontFamily: 'var(--font-secondary)', fontSize: '0.75rem', color: 'var(--text-secondary)', letterSpacing: '0.1em', marginBottom: '16px' }}>COMPLETED GOALS</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {goals
              .filter((g) => g.status === 'COMPLETED')
              .map((goal) => (
                <div key={goal.id} className="glass-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', opacity: 0.85, width: '100%', boxSizing: 'border-box' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div className="goal-icon-wrapper" style={{ width: '32px', height: '32px' }}>{getIconForCategory(goal.category)}</div>
                    <div>
                      <div style={{ fontFamily: 'var(--font-primary)', fontSize: '1rem' }}>{goal.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{formatCurrency(goal.targetAmount)}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div style={{ fontFamily: 'var(--font-primary)', color: 'var(--text-positive)' }}>100%</div>
                    <button className="icon-btn" onClick={() => handleAction(goal.id, 'details')}><ArrowRight size={16} /></button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* --- Modals & Panels --- */}
      <CreateEditModal
        isOpen={activeModal === 'create' || activeModal === 'edit'}
        onClose={() => setActiveModal(null)}
        goal={activeModal === 'edit' ? selectedGoal : null}
        onSave={saveGoal}
      />

      <ContributionModal
        isOpen={activeModal === 'contribution'}
        onClose={() => setActiveModal(null)}
        goals={goals}
        initialGoalId={selectedGoalId}
        onSave={handleAddContributionSubmit}
      />

      <DeleteModal
        isOpen={activeModal === 'delete'}
        onClose={() => setActiveModal(null)}
        goal={selectedGoal}
        onConfirm={deleteGoal}
      />

      {/* Goal Details & Contribution History Side Panel */}
      {activePanel === 'details' && selectedGoal && (
        <div className="goals-modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setActivePanel(null); }}>
          <div className="goals-side-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div className="goal-icon-wrapper">{getIconForCategory(selectedGoal.category)}</div>
                <h2 style={{ fontFamily: 'var(--font-primary)', fontSize: '1.25rem' }}>{selectedGoal.name}</h2>
              </div>
              <button className="icon-btn" onClick={() => setActivePanel(null)}><X size={20} /></button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '16px 0 24px' }}>
              <div style={{ position: 'relative', width: '170px', height: '170px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg viewBox="0 0 200 200" style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}>
                  <circle cx="100" cy="100" r="90" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />
                  <circle
                    cx="100"
                    cy="100"
                    r="90"
                    fill="none"
                    stroke={selectedGoal.status === 'COMPLETED' ? 'var(--text-positive)' : 'var(--accent-gold)'}
                    strokeWidth="8"
                    strokeDasharray={`${Math.min(100, (selectedGoal.currentAmount / selectedGoal.targetAmount) * 100) / 100 * (2 * Math.PI * 90)} ${2 * Math.PI * 90}`}
                    style={{ transition: 'stroke-dasharray 0.8s ease' }}
                  />
                </svg>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-primary)', fontSize: '2.25rem' }}>
                    {Math.min(100, (selectedGoal.currentAmount / selectedGoal.targetAmount) * 100).toFixed(1)}%
                  </span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>PROGRESS</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>SAVED</div>
                <div style={{ fontFamily: 'var(--font-primary)', fontSize: '1.15rem' }}>{formatCurrency(selectedGoal.currentAmount)}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>TARGET</div>
                <div style={{ fontFamily: 'var(--font-primary)', fontSize: '1.15rem' }}>{formatCurrency(selectedGoal.targetAmount)}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>REMAINING</div>
                <div style={{ fontFamily: 'var(--font-primary)', fontSize: '1.15rem' }}>{formatCurrency(Math.max(0, selectedGoal.targetAmount - selectedGoal.currentAmount))}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>NEEDED / MONTH</div>
                <div style={{ fontFamily: 'var(--font-primary)', fontSize: '1.15rem', color: 'var(--accent-gold)' }}>{formatCurrency(selectedGoal.requiredMonthly)}</div>
              </div>
            </div>

            {/* Contribution History */}
            <div className="glass-card" style={{ padding: '16px', marginBottom: '20px' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', letterSpacing: '0.08em', marginBottom: '12px' }}>
                CONTRIBUTION HISTORY ({selectedGoal.contributions.length})
              </div>
              {selectedGoal.contributions.length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>No contributions logged yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '160px', overflowY: 'auto' }}>
                  {selectedGoal.contributions.map((c) => (
                    <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', paddingBottom: '6px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <div>
                        <div style={{ color: 'var(--text-primary)' }}>{c.note || c.name || 'Contribution'}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                          {new Date(c.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </div>
                      </div>
                      <div style={{ color: 'var(--text-positive)', fontFamily: 'var(--font-primary)' }}>
                        +{formatCurrency(c.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Simulator goal={selectedGoal} />

            <div style={{ marginTop: '20px', display: 'flex', gap: '12px' }}>
              <button className="goals-primary-btn" style={{ flex: 1 }} onClick={() => { setActivePanel(null); setActiveModal('edit'); }}>EDIT GOAL</button>
              {selectedGoal.status !== 'COMPLETED' && (
                <button className="goals-secondary-btn" style={{ flex: 1 }} onClick={() => { setActivePanel(null); setActiveModal('contribution'); }}>ADD FUNDS</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Optimize Goals / Simulator Modal */}
      {activePanel === 'optimize' && createPortal(
        <div className={`qa-overlay center ${isClosing ? 'closing' : 'opening'}`} onClick={closePanel}>
          <div className={`qa-panel floating ${isClosing ? 'closing' : 'opening'}`} onClick={(e) => e.stopPropagation()} style={{ width: '480px', maxWidth: '92vw', overflow: 'hidden' }}>
            <button className="qa-close-btn" onClick={closePanel}><X size={24} /></button>
            <div className="qa-panel-content" style={{ display: 'flex', flexDirection: 'column', maxHeight: '80vh' }}>
              {successType !== 'optimize' ? (
                <>
                  <h2 style={{ fontFamily: 'var(--font-primary)', fontSize: '1.25rem', marginBottom: '20px', textTransform: 'uppercase' }}>OPTIMIZE YOUR GOALS</h2>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', padding: '12px 16px', background: 'rgba(201, 164, 108, 0.1)', borderRadius: '8px', color: 'var(--accent-gold)' }}>
                    <Sparkles size={16} />
                    <span style={{ fontSize: '0.85rem' }}>Recommended monthly pacing based on your target dates.</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1, overflowY: 'auto', paddingRight: '4px' }}>
                    {goals.filter((g) => g.status !== 'COMPLETED').map((goal) => (
                      <div key={goal.id} className="glass-card" style={{ padding: '14px 16px', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', flexShrink: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                          <div style={{ fontFamily: 'var(--font-primary)', fontSize: '0.9rem', textTransform: 'uppercase' }}>{goal.name}</div>
                          <div style={{ fontSize: '0.72rem', color: goal.status === 'ON TRACK' ? 'var(--text-positive)' : '#f59e0b', letterSpacing: '0.05em' }}>{goal.status}</div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Configured Monthly</span>
                          <span style={{ fontFamily: 'var(--font-primary)', fontSize: '0.9rem' }}>{formatCurrency(goal.monthlyContribution)}/mo</span>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Required for Target</span>
                          <span style={{ color: 'var(--accent-gold)', fontFamily: 'var(--font-primary)', fontSize: '0.9rem' }}>
                            {formatCurrency(goal.requiredMonthly)}/mo
                          </span>
                        </div>
                      </div>
                    ))}
                    {goals.filter((g) => g.status !== 'COMPLETED').length === 0 && (
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', textAlign: 'center', padding: '20px 0' }}>
                        All your goals are already completed!
                      </div>
                    )}
                  </div>

                  {goals.filter((g) => g.status !== 'COMPLETED').length > 0 && (
                    <div style={{ marginTop: '20px' }}>
                      <button
                        className="qa-btn-primary"
                        style={{ width: '100%' }}
                        disabled={optimizing}
                        onClick={applyOptimization}
                      >
                        {optimizing ? 'APPLYING...' : 'APPLY RECOMMENDED PACING'}
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '32px 0' }}>
                  <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(46, 204, 113, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
                    <TrendingUp size={32} color="var(--text-positive)" strokeWidth={3} />
                  </div>
                  <h3 style={{ fontFamily: 'var(--font-primary)', fontSize: '1.4rem', marginBottom: '8px' }}>Optimization Applied!</h3>
                  <p style={{ color: 'var(--text-secondary)' }}>Your goal pacing targets have been updated.</p>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

// --- Subcomponents (Hooks always declared before any conditional return!) ---

function CreateEditModal({ isOpen, onClose, goal, onSave }: any) {
  const { shouldRender, isClosing } = useDelayedUnmount(isOpen, 300);

  const defaultMonth = () => {
    const d = new Date();
    d.setMonth(d.getMonth() + 12);
    return d.toISOString().slice(0, 7);
  };

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Personal');
  const [priority, setPriority] = useState<GoalPriority>('MEDIUM');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [monthlyContribution, setMonthlyContribution] = useState('');
  const [targetDate, setTargetDate] = useState(defaultMonth());
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (goal) {
        setName(goal.name || '');
        setCategory(goal.category || 'Personal');
        setPriority((goal.priority as GoalPriority) || 'MEDIUM');
        setTargetAmount(String(goal.targetAmount || ''));
        setCurrentAmount(String(goal.currentAmount ?? 0));
        setMonthlyContribution(goal.monthlyContribution ? String(goal.monthlyContribution) : '');
        setTargetDate(goal.targetDate || defaultMonth());
      } else {
        setName('');
        setCategory('Personal');
        setPriority('MEDIUM');
        setTargetAmount('');
        setCurrentAmount('0');
        setMonthlyContribution('');
        setTargetDate(defaultMonth());
      }
      setError('');
    }
  }, [isOpen, goal]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    if (isOpen) window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!shouldRender) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = Number(targetAmount);
    const currentNum = Number(currentAmount || 0);
    const monthlyNum = monthlyContribution ? Number(monthlyContribution) : undefined;

    if (!name.trim()) return setError('Goal name is required.');
    if (!targetNum || targetNum <= 0) return setError('Target amount must be greater than 0.');
    if (currentNum < 0) return setError('Saved amount cannot be negative.');
    if (!targetDate) return setError('Target date is required.');

    try {
      setSubmitting(true);
      setError('');
      await onSave({
        name: name.trim(),
        category,
        priority,
        targetAmount: targetNum,
        currentAmount: currentNum,
        monthlyContribution: monthlyNum,
        targetDate,
      });
    } catch (err: any) {
      setError(err.message || 'Failed to save goal.');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div className={`goals-modal-overlay ${isClosing ? 'closing' : ''}`} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="goals-modal-content">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2 style={{ fontFamily: 'var(--font-primary)', fontSize: '1.25rem' }}>{goal ? 'EDIT GOAL' : 'CREATE A NEW GOAL'}</h2>
          <button className="icon-btn" onClick={onClose}><X size={20} /></button>
        </div>

        {error && (
          <div style={{ color: '#ef4444', fontSize: '0.875rem', marginBottom: '16px', padding: '12px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="goals-form-group">
            <label className="goals-label">GOAL NAME</label>
            <input className="goals-input" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Bike, Emergency Fund" autoFocus />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="goals-form-group">
              <label className="goals-label">CATEGORY</label>
              <select className="goals-select" value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="goals-form-group">
              <label className="goals-label">PRIORITY</label>
              <select className="goals-select" value={priority} onChange={(e) => setPriority(e.target.value as GoalPriority)}>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="goals-form-group">
              <label className="goals-label">TARGET AMOUNT (₹)</label>
              <input className="goals-input" type="number" min="1" step="0.01" value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} placeholder="100000" />
            </div>
            <div className="goals-form-group">
              <label className="goals-label">{goal ? 'SAVED AMOUNT (₹)' : 'INITIAL SAVED (₹)'}</label>
              <input className="goals-input" type="number" min="0" step="0.01" value={currentAmount} onChange={(e) => setCurrentAmount(e.target.value)} placeholder="0" />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="goals-form-group">
              <label className="goals-label">MONTHLY PLAN (₹, OPTIONAL)</label>
              <input className="goals-input" type="number" min="0" step="0.01" value={monthlyContribution} onChange={(e) => setMonthlyContribution(e.target.value)} placeholder="Auto-calculated" />
            </div>
            <div className="goals-form-group">
              <label className="goals-label">TARGET DATE</label>
              <input className="goals-input" type="month" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '16px', marginTop: '24px' }}>
            <button type="button" className="goals-secondary-btn" style={{ flex: 1 }} onClick={onClose}>CANCEL</button>
            <button type="submit" className="goals-primary-btn" style={{ flex: 1 }} disabled={submitting}>
              {submitting ? 'SAVING...' : (goal ? 'SAVE CHANGES' : 'CREATE GOAL')}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

function ContributionModal({ isOpen, onClose, goals, initialGoalId, onSave }: {
  isOpen: boolean;
  onClose: () => void;
  goals: LiveGoal[];
  initialGoalId: string | null;
  onSave: (payload: { goalId: string; amount: number; date: string; note?: string }) => Promise<void>;
}) {
  const { shouldRender, isClosing } = useDelayedUnmount(isOpen, 300);

  const [goalId, setGoalId] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      const preferred = initialGoalId && goals.some((g) => g.id === initialGoalId)
        ? initialGoalId
        : (goals.find((g) => g.status !== 'COMPLETED')?.id || goals[0]?.id || '');
      setGoalId(preferred);
      setAmount('');
      setDate(new Date().toISOString().slice(0, 10));
      setNote('');
      setError('');
    }
  }, [isOpen, initialGoalId, goals]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    if (isOpen) window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!shouldRender) return null;

  const selectedGoal = goals.find((g) => g.id === goalId) || null;
  const amtNum = Number(amount) || 0;
  const previewTotal = selectedGoal ? selectedGoal.currentAmount + amtNum : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalId) return setError('Please select a goal.');
    if (!amtNum || amtNum <= 0) return setError('Contribution amount must be greater than 0.');

    try {
      setSubmitting(true);
      setError('');
      await onSave({ goalId, amount: amtNum, date, note: note.trim() || undefined });
    } catch (err: any) {
      setError(err.message || 'Failed to add contribution.');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div className={`goals-modal-overlay ${isClosing ? 'closing' : ''}`} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="goals-modal-content" style={{ maxWidth: '440px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{ fontFamily: 'var(--font-primary)', fontSize: '1.25rem' }}>ADD CONTRIBUTION</h2>
          <button className="icon-btn" onClick={onClose}><X size={20} /></button>
        </div>

        {goals.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>Create a goal first before adding a contribution.</p>
        ) : (
          <form onSubmit={handleSubmit}>
            {error && (
              <div style={{ color: '#ef4444', fontSize: '0.85rem', marginBottom: '14px', padding: '10px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px' }}>
                {error}
              </div>
            )}

            <div className="goals-form-group">
              <label className="goals-label">SELECT GOAL</label>
              <select className="goals-select" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({formatCurrency(g.currentAmount)} / {formatCurrency(g.targetAmount)})
                  </option>
                ))}
              </select>
            </div>

            {selectedGoal && (
              <div style={{ marginBottom: '18px', padding: '12px 14px', borderRadius: '10px', background: 'rgba(201,164,108,0.06)', border: '1px solid rgba(201,164,108,0.18)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>CURRENT SAVED</div>
                  <div style={{ fontFamily: 'var(--font-primary)', color: 'var(--accent-gold)', fontSize: '1.15rem' }}>
                    {formatCurrency(selectedGoal.currentAmount)}
                  </div>
                </div>
                {amtNum > 0 && (
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>NEW TOTAL</div>
                    <div style={{ fontFamily: 'var(--font-primary)', color: previewTotal >= selectedGoal.targetAmount ? 'var(--text-positive)' : 'var(--text-primary)', fontSize: '1.15rem' }}>
                      {formatCurrency(previewTotal)}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="goals-form-group">
              <label className="goals-label">CONTRIBUTION AMOUNT (₹)</label>
              <input className="goals-input" type="number" min="1" step="0.01" autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 5000" />
            </div>

            <div className="goals-form-group">
              <label className="goals-label">DATE</label>
              <input className="goals-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>

            <div className="goals-form-group">
              <label className="goals-label">NOTE (OPTIONAL)</label>
              <input className="goals-input" type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Monthly salary transfer" />
            </div>

            <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
              <button type="button" className="goals-secondary-btn" style={{ flex: 1 }} onClick={onClose}>CANCEL</button>
              <button type="submit" className="goals-primary-btn" style={{ flex: 1 }} disabled={submitting}>
                {submitting ? 'ADDING...' : 'ADD CONTRIBUTION'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}

function DeleteModal({ isOpen, onClose, goal, onConfirm }: any) {
  const { shouldRender, isClosing } = useDelayedUnmount(isOpen, 300);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    if (isOpen) window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!shouldRender || !goal) return null;

  return createPortal(
    <div className={`goals-modal-overlay ${isClosing ? 'closing' : ''}`} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="goals-modal-content" style={{ maxWidth: '400px' }}>
        <h2 style={{ fontFamily: 'var(--font-primary)', fontSize: '1.25rem', marginBottom: '16px', color: '#ef4444' }}>DELETE GOAL?</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>
          Are you sure you want to remove <strong>{goal.name}</strong>? Contribution savings records will be preserved.
        </p>
        <div style={{ display: 'flex', gap: '16px' }}>
          <button className="goals-secondary-btn" style={{ flex: 1 }} onClick={onClose}>CANCEL</button>
          <button className="goals-primary-btn" style={{ flex: 1, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.2)' }} onClick={onConfirm}>DELETE GOAL</button>
        </div>
      </div>
    </div>,
    document.body
  );
}

function Simulator({ goal }: { goal: LiveGoal }) {
  const [simMonthly, setSimMonthly] = useState(goal?.monthlyContribution || 5000);

  useEffect(() => {
    setSimMonthly(goal?.monthlyContribution || 5000);
  }, [goal?.id, goal?.monthlyContribution]);

  const estimatedMonths = calculateMonthsRemaining(goal.currentAmount, goal.targetAmount, simMonthly);
  const estimatedDate = getEstimatedDate(estimatedMonths);
  const originalMonths = calculateMonthsRemaining(goal.currentAmount, goal.targetAmount, goal.monthlyContribution);
  const monthsSaved = originalMonths !== -1 && estimatedMonths !== -1 ? originalMonths - estimatedMonths : 0;

  return (
    <div className="glass-card" style={{ padding: '20px', background: 'rgba(201, 164, 108, 0.05)', border: '1px solid rgba(201, 164, 108, 0.15)' }}>
      <h3 style={{ fontFamily: 'var(--font-secondary)', fontSize: '0.75rem', color: 'var(--accent-gold)', letterSpacing: '0.1em', marginBottom: '12px' }}>WHAT IF YOU SAVED MORE?</h3>
      <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>Adjust monthly contribution to preview your completion timeline.</p>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Monthly</span>
        <span style={{ fontFamily: 'var(--font-primary)', color: 'var(--accent-gold)' }}>{formatCurrency(simMonthly)}/mo</span>
      </div>

      <input
        type="range"
        className="goals-slider"
        min={500}
        max={Math.max(50000, goal.targetAmount)}
        step={500}
        value={simMonthly}
        onChange={(e) => setSimMonthly(Number(e.target.value))}
      />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '18px' }}>
        <div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>NEW COMPLETION</div>
          <div style={{ fontFamily: 'var(--font-primary)', color: 'var(--text-primary)' }}>{estimatedDate}</div>
        </div>
        <div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>TIMELINE CHANGE</div>
          <div style={{ fontFamily: 'var(--font-primary)', color: monthsSaved > 0 ? 'var(--text-positive)' : 'var(--text-secondary)' }}>
            {monthsSaved > 0 ? `${monthsSaved} months faster` : monthsSaved < 0 ? `${Math.abs(monthsSaved)} months slower` : 'No change'}
          </div>
        </div>
      </div>
    </div>
  );
}
