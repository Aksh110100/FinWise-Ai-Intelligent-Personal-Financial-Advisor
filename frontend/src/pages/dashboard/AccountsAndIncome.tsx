import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Landmark, Wallet, Plus, Edit2, Trash2, Search, X, TrendingUp } from 'lucide-react';
import { accountApi, AccountType, FinancialAccount } from '../../api/accountService';
import { incomeApi, IncomeRecord } from '../../api/incomeService';
import { useDashboard } from '../../context/DashboardContext';
import { CustomSelect } from '../../components/dashboard-premium/quick-actions/CustomSelect';
import '../../styles/expenses.css';

const ACCOUNT_TYPES: AccountType[] = ['BANK', 'CASH', 'CREDIT_CARD', 'DEBIT_CARD', 'WALLET', 'OTHER'];
const INCOME_SOURCES = ['Salary', 'Freelance', 'Business', 'Investment', 'Bonus', 'Other'];

export const AccountsAndIncome: React.FC = () => {
  const { refresh: refreshDashboard } = useDashboard();

  // Accounts state
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [totalBalance, setTotalBalance] = useState<number>(0);
  const [accSearch, setAccSearch] = useState('');
  const [accTypeFilter, setAccTypeFilter] = useState('ALL');
  const [accLoading, setAccLoading] = useState(true);

  // Account modal state
  const [accModalOpen, setAccModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<FinancialAccount | null>(null);
  const [accForm, setAccForm] = useState({
    name: '',
    type: 'BANK' as AccountType,
    institutionName: '',
    accountNumberMasked: '',
    balance: '',
    isActive: true,
  });

  // Income state
  const [incomes, setIncomes] = useState<IncomeRecord[]>([]);
  const [incSearch, setIncSearch] = useState('');
  const [incSourceFilter, setIncSourceFilter] = useState('All');
  const [incLoading, setIncLoading] = useState(true);

  // Income modal state
  const [incModalOpen, setIncModalOpen] = useState(false);
  const [editingIncome, setEditingIncome] = useState<IncomeRecord | null>(null);
  const [incForm, setIncForm] = useState({
    amount: '',
    source: 'Salary',
    date: new Date().toISOString().split('T')[0],
    description: '',
  });

  const [error, setError] = useState<string | null>(null);

  const loadAccounts = useCallback(async () => {
    try {
      setAccLoading(true);
      const res = await accountApi.getAccounts({
        search: accSearch || undefined,
        type: accTypeFilter !== 'ALL' ? accTypeFilter : undefined,
      });
      setAccounts(res.items || []);
      setTotalBalance(res.totalBalance || 0);
    } catch (err: any) {
      setError(err.message || 'Failed to load accounts');
    } finally {
      setAccLoading(false);
    }
  }, [accSearch, accTypeFilter]);

  const loadIncomes = useCallback(async () => {
    try {
      setIncLoading(true);
      const res = await incomeApi.getIncomes({
        search: incSearch || undefined,
        source: incSourceFilter !== 'All' ? incSourceFilter : undefined,
        limit: 50,
      });
      setIncomes(res.items || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load incomes');
    } finally {
      setIncLoading(false);
    }
  }, [incSearch, incSourceFilter]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  useEffect(() => {
    loadIncomes();
  }, [loadIncomes]);

  useEffect(() => {
    if (!accModalOpen && !incModalOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAccModalOpen(false);
        setIncModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [accModalOpen, incModalOpen]);

  const openCreateAccount = () => {
    setEditingAccount(null);
    setAccForm({ name: '', type: 'BANK', institutionName: '', accountNumberMasked: '', balance: '', isActive: true });
    setAccModalOpen(true);
  };

  const openEditAccount = (acc: FinancialAccount) => {
    setEditingAccount(acc);
    setAccForm({
      name: acc.name,
      type: acc.type,
      institutionName: acc.institutionName || '',
      accountNumberMasked: acc.accountNumberMasked || '',
      balance: String(Number(acc.balance)),
      isActive: acc.isActive,
    });
    setAccModalOpen(true);
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setError(null);
      const payload = {
        name: accForm.name,
        type: accForm.type,
        institutionName: accForm.institutionName || undefined,
        accountNumberMasked: accForm.accountNumberMasked || undefined,
        balance: Number(accForm.balance || 0),
        isActive: accForm.isActive,
      };
      if (editingAccount) {
        await accountApi.updateAccount(editingAccount.id, payload);
      } else {
        await accountApi.createAccount(payload);
      }
      setAccModalOpen(false);
      await loadAccounts();
      window.dispatchEvent(new Event('accountUpdated'));
      refreshDashboard();
    } catch (err: any) {
      setError(err.message || 'Failed to save account');
    }
  };

  const handleDeleteAccount = async (acc: FinancialAccount) => {
    if (!window.confirm(`Delete account "${acc.name}"? Transaction history will be preserved.`)) return;
    try {
      await accountApi.deleteAccount(acc.id);
      await loadAccounts();
      window.dispatchEvent(new Event('accountUpdated'));
      refreshDashboard();
    } catch (err: any) {
      setError(err.message || 'Failed to delete account');
    }
  };

  const openCreateIncome = () => {
    setEditingIncome(null);
    setIncForm({ amount: '', source: 'Salary', date: new Date().toISOString().split('T')[0], description: '' });
    setIncModalOpen(true);
  };

  const openEditIncome = (inc: IncomeRecord) => {
    setEditingIncome(inc);
    setIncForm({
      amount: String(Number(inc.amount)),
      source: inc.source || 'Salary',
      date: inc.date ? new Date(inc.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      description: inc.description || inc.notes || '',
    });
    setIncModalOpen(true);
  };

  const handleSaveIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setError(null);
      const payload = {
        amount: Number(incForm.amount),
        source: incForm.source,
        date: incForm.date,
        description: incForm.description || undefined,
      };
      if (editingIncome) {
        await incomeApi.updateIncome(editingIncome.id, payload);
        window.dispatchEvent(new Event('incomeUpdated'));
      } else {
        await incomeApi.createIncome(payload);
        window.dispatchEvent(new Event('incomeAdded'));
      }
      setIncModalOpen(false);
      await loadIncomes();
      refreshDashboard();
    } catch (err: any) {
      setError(err.message || 'Failed to save income');
    }
  };

  const handleDeleteIncome = async (inc: IncomeRecord) => {
    if (!window.confirm(`Delete income "${inc.source}" (₹${Number(inc.amount).toLocaleString('en-IN')})?`)) return;
    try {
      await incomeApi.deleteIncome(inc.id);
      await loadIncomes();
      window.dispatchEvent(new Event('incomeDeleted'));
      refreshDashboard();
    } catch (err: any) {
      setError(err.message || 'Failed to delete income');
    }
  };

  const totalIncomeSum = incomes.reduce((sum, inc) => sum + Number(inc.amount || 0), 0);

  return (
    <div style={{ maxWidth: '1280px', margin: '0 auto', width: '100%', padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-primary)', fontSize: '2.25rem', fontWeight: 300, letterSpacing: '0.05em', margin: '0 0 8px 0' }}>
            ACCOUNTS & INCOME
          </h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.9rem' }}>
            Manage your bank accounts, wallets, and income streams.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="premium-btn ghost" onClick={openCreateAccount} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Plus size={16} /> ADD ACCOUNT
          </button>
          <button className="premium-btn primary" onClick={openCreateIncome} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Plus size={16} /> ADD INCOME
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', marginBottom: '20px', borderRadius: '8px', background: 'rgba(231, 76, 60, 0.12)', border: '1px solid rgba(231, 76, 60, 0.35)', color: '#E74C3C' }}>
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px', marginBottom: '32px' }}>
        <div className="glass-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-secondary)', fontSize: '0.75rem', letterSpacing: '0.08em', marginBottom: '8px' }}>
            <Landmark size={16} color="var(--accent-gold)" /> ACTIVE ACCOUNT BALANCE
          </div>
          <div style={{ fontFamily: 'var(--font-primary)', fontSize: '2rem', color: 'var(--accent-gold)' }}>
            ₹{totalBalance.toLocaleString('en-IN')}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {accounts.filter(a => a.isActive).length} active / {accounts.length} total accounts
          </div>
        </div>

        <div className="glass-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-secondary)', fontSize: '0.75rem', letterSpacing: '0.08em', marginBottom: '8px' }}>
            <TrendingUp size={16} color="#2ECC71" /> RECORDED INCOME
          </div>
          <div style={{ fontFamily: 'var(--font-primary)', fontSize: '2rem', color: '#2ECC71' }}>
            ₹{totalIncomeSum.toLocaleString('en-IN')}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {incomes.length} income entries
          </div>
        </div>
      </div>

      {/* Financial Accounts Section */}
      <div className="glass-card" style={{ padding: '28px', marginBottom: '28px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '1rem', letterSpacing: '0.08em', color: 'var(--text-primary)', margin: 0 }}>FINANCIAL ACCOUNTS</h2>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
              <input
                type="text"
                placeholder="Search accounts..."
                value={accSearch}
                onChange={(e) => setAccSearch(e.target.value)}
                style={{ padding: '8px 12px 8px 32px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: '#fff', fontSize: '0.85rem' }}
              />
            </div>
            <select
              value={accTypeFilter}
              onChange={(e) => setAccTypeFilter(e.target.value)}
              style={{ padding: '8px 12px', background: '#14171C', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: '#fff', fontSize: '0.85rem' }}
            >
              <option value="ALL">All Types</option>
              {ACCOUNT_TYPES.map((t) => (
                <option key={t} value={t}>{t.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
        </div>

        {accLoading ? (
          <div style={{ color: 'var(--text-secondary)', padding: '20px 0' }}>Loading accounts...</div>
        ) : accounts.length === 0 ? (
          <div style={{ color: 'var(--text-secondary)', padding: '24px 0', textAlign: 'center' }}>
            No financial accounts added yet. Click "ADD ACCOUNT" to create one.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
            {accounts.map((acc) => (
              <div
                key={acc.id}
                style={{
                  padding: '18px',
                  borderRadius: '10px',
                  background: 'rgba(255,255,255,0.03)',
                  border: `1px solid ${acc.isActive ? 'rgba(227,184,115,0.22)' : 'rgba(255,255,255,0.08)'}`,
                  opacity: acc.isActive ? 1 : 0.65,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                  <div>
                    <div style={{ fontWeight: 600, color: '#fff', fontSize: '1rem' }}>{acc.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {acc.type.replace('_', ' ')} {acc.institutionName ? `• ${acc.institutionName}` : ''} {acc.accountNumberMasked ? `• ${acc.accountNumberMasked}` : ''}
                    </div>
                  </div>
                  <span style={{ fontSize: '0.7rem', padding: '3px 8px', borderRadius: '999px', background: acc.isActive ? 'rgba(46,204,113,0.12)' : 'rgba(255,255,255,0.08)', color: acc.isActive ? '#2ECC71' : 'var(--text-secondary)' }}>
                    {acc.isActive ? 'ACTIVE' : 'ARCHIVED'}
                  </span>
                </div>
                <div style={{ fontFamily: 'var(--font-primary)', fontSize: '1.5rem', color: 'var(--accent-gold)', marginBottom: '14px' }}>
                  ₹{Number(acc.balance).toLocaleString('en-IN')}
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '10px' }}>
                  <button
                    onClick={() => openEditAccount(acc)}
                    style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'transparent', border: 'none', color: 'var(--accent-gold)', cursor: 'pointer', fontSize: '0.8rem' }}
                  >
                    <Edit2 size={14} /> Edit
                  </button>
                  <button
                    onClick={() => handleDeleteAccount(acc)}
                    style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'transparent', border: 'none', color: '#E74C3C', cursor: 'pointer', fontSize: '0.8rem' }}
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Income Records Section */}
      <div className="glass-card" style={{ padding: '28px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '1rem', letterSpacing: '0.08em', color: 'var(--text-primary)', margin: 0 }}>INCOME HISTORY</h2>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
              <input
                type="text"
                placeholder="Search income..."
                value={incSearch}
                onChange={(e) => setIncSearch(e.target.value)}
                style={{ padding: '8px 12px 8px 32px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: '#fff', fontSize: '0.85rem' }}
              />
            </div>
            <select
              value={incSourceFilter}
              onChange={(e) => setIncSourceFilter(e.target.value)}
              style={{ padding: '8px 12px', background: '#14171C', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: '#fff', fontSize: '0.85rem' }}
            >
              <option value="All">All Sources</option>
              {INCOME_SOURCES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        {incLoading ? (
          <div style={{ color: 'var(--text-secondary)', padding: '20px 0' }}>Loading income records...</div>
        ) : incomes.length === 0 ? (
          <div style={{ color: 'var(--text-secondary)', padding: '24px 0', textAlign: 'center' }}>
            No income records found. Click "ADD INCOME" to record your earnings.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', textAlign: 'left', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '12px 8px' }}>DATE</th>
                  <th style={{ padding: '12px 8px' }}>SOURCE</th>
                  <th style={{ padding: '12px 8px' }}>DESCRIPTION</th>
                  <th style={{ padding: '12px 8px', textAlign: 'right' }}>AMOUNT</th>
                  <th style={{ padding: '12px 8px', textAlign: 'right' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {incomes.map((inc) => (
                  <tr key={inc.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <td style={{ padding: '12px 8px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      {new Date(inc.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td style={{ padding: '12px 8px', fontWeight: 500, color: '#fff' }}>{inc.source}</td>
                    <td style={{ padding: '12px 8px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      {inc.description || inc.notes || '—'}
                    </td>
                    <td style={{ padding: '12px 8px', textAlign: 'right', color: '#2ECC71', fontFamily: 'var(--font-primary)', fontSize: '1rem' }}>
                      +₹{Number(inc.amount).toLocaleString('en-IN')}
                    </td>
                    <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                      <button
                        onClick={() => openEditIncome(inc)}
                        style={{ background: 'transparent', border: 'none', color: 'var(--accent-gold)', cursor: 'pointer', marginRight: '12px' }}
                        title="Edit Income"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        onClick={() => handleDeleteIncome(inc)}
                        style={{ background: 'transparent', border: 'none', color: '#E74C3C', cursor: 'pointer' }}
                        title="Delete Income"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Account Create/Edit Modal */}
      {accModalOpen && createPortal(
        <div className="qa-overlay center opening" onClick={() => setAccModalOpen(false)}>
          <div className="qa-panel floating opening" onClick={(e) => e.stopPropagation()} style={{ width: '480px', maxWidth: '92vw', overflow: 'hidden' }}>
            <button className="qa-close-btn" onClick={() => setAccModalOpen(false)} aria-label="Close modal">
              <X size={22} />
            </button>
            <div className="qa-panel-content">
              <form className="qa-form" onSubmit={handleSaveAccount} style={{ gap: '20px' }}>
                <div className="qa-form-header">
                  <div className="qa-ambient-glow" />
                  <h2 style={{ marginBottom: '12px' }}>{editingAccount ? 'EDIT ACCOUNT' : 'ADD FINANCIAL ACCOUNT'}</h2>
                </div>
                <div className="qa-form-group">
                  <label>ACCOUNT NAME</label>
                  <input type="text" required value={accForm.name} onChange={(e) => setAccForm({ ...accForm, name: e.target.value })} placeholder="e.g. HDFC Salary Account" />
                </div>
                <div className="qa-form-group">
                  <label>ACCOUNT TYPE</label>
                  <CustomSelect
                    value={accForm.type}
                    onChange={(val) => setAccForm({ ...accForm, type: val as AccountType })}
                    placeholder="Select account type..."
                    options={ACCOUNT_TYPES.map((t) => ({ value: t, label: t.replace('_', ' ') }))}
                  />
                </div>
                <div className="qa-form-group">
                  <label>INSTITUTION (OPTIONAL)</label>
                  <input type="text" value={accForm.institutionName} onChange={(e) => setAccForm({ ...accForm, institutionName: e.target.value })} placeholder="e.g. HDFC Bank" />
                </div>
                <div className="qa-form-group">
                  <label>MASKED NUMBER (OPTIONAL)</label>
                  <input type="text" value={accForm.accountNumberMasked} onChange={(e) => setAccForm({ ...accForm, accountNumberMasked: e.target.value })} placeholder="e.g. XXXX-1234" />
                </div>
                <div className="qa-form-group">
                  <label>BALANCE</label>
                  <div className="qa-amount-input" style={{ fontSize: '2rem' }}>
                    <span>₹</span>
                    <input type="number" step="0.01" required value={accForm.balance} onChange={(e) => setAccForm({ ...accForm, balance: e.target.value })} placeholder="0.00" />
                  </div>
                </div>
                {editingAccount && (
                  <div className="qa-form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: '10px' }}>
                    <input type="checkbox" checked={accForm.isActive} onChange={(e) => setAccForm({ ...accForm, isActive: e.target.checked })} id="acc-active-toggle" style={{ width: '16px', height: '16px', flex: 'none' }} />
                    <label htmlFor="acc-active-toggle" style={{ margin: 0, cursor: 'pointer' }}>Account Active</label>
                  </div>
                )}
                <div className="qa-form-actions" style={{ marginTop: '12px' }}>
                  <button type="button" className="qa-btn-cancel" onClick={() => setAccModalOpen(false)}>CANCEL</button>
                  <button type="submit" className="qa-btn-primary">{editingAccount ? 'SAVE CHANGES →' : 'CREATE ACCOUNT →'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Income Create/Edit Modal */}
      {incModalOpen && createPortal(
        <div className="qa-overlay center opening" onClick={() => setIncModalOpen(false)}>
          <div className="qa-panel floating opening" onClick={(e) => e.stopPropagation()} style={{ width: '480px', maxWidth: '92vw', overflow: 'hidden' }}>
            <button className="qa-close-btn" onClick={() => setIncModalOpen(false)} aria-label="Close modal">
              <X size={22} />
            </button>
            <div className="qa-panel-content">
              <form className="qa-form" onSubmit={handleSaveIncome} style={{ gap: '20px' }}>
                <div className="qa-form-header">
                  <div className="qa-ambient-glow" />
                  <h2 style={{ marginBottom: '12px' }}>{editingIncome ? 'EDIT INCOME' : 'ADD INCOME'}</h2>
                </div>
                <div className="qa-form-group">
                  <label>AMOUNT</label>
                  <div className="qa-amount-input text-emerald" style={{ fontSize: '2rem' }}>
                    <span>₹</span>
                    <input type="number" step="0.01" min="0.01" required value={incForm.amount} onChange={(e) => setIncForm({ ...incForm, amount: e.target.value })} placeholder="0.00" autoFocus />
                  </div>
                </div>
                <div className="qa-form-group">
                  <label>SOURCE</label>
                  <CustomSelect
                    value={incForm.source}
                    onChange={(val) => setIncForm({ ...incForm, source: val })}
                    placeholder="Select source..."
                    options={INCOME_SOURCES.map((s) => ({ value: s, label: s }))}
                  />
                </div>
                <div className="qa-form-group">
                  <label>DATE</label>
                  <input type="date" required value={incForm.date} onChange={(e) => setIncForm({ ...incForm, date: e.target.value })} />
                </div>
                <div className="qa-form-group">
                  <label>DESCRIPTION (OPTIONAL)</label>
                  <input type="text" value={incForm.description} onChange={(e) => setIncForm({ ...incForm, description: e.target.value })} placeholder="e.g. Monthly salary" />
                </div>
                <div className="qa-form-actions" style={{ marginTop: '12px' }}>
                  <button type="button" className="qa-btn-cancel" onClick={() => setIncModalOpen(false)}>CANCEL</button>
                  <button type="submit" className="qa-btn-primary">{editingIncome ? 'SAVE CHANGES →' : 'ADD INCOME →'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default AccountsAndIncome;
