import React, { useState } from 'react';
import { 
  Sparkles, TrendingUp, Shield, BarChart3, ChevronRight, 
  CheckCircle2, AlertTriangle, ArrowRight, Info, PlusCircle, Check
} from 'lucide-react';
import { 
  investmentApi, 
  MutualFundRecommendation, 
  ETFRecommendation, 
  MediclaimRecommendation 
} from '../../api/investmentService';

interface AIRecommendationsProps {
  onQuickAdd?: (asset: { name: string; type: string; amount?: number }) => void;
}

export const AIRecommendations: React.FC<AIRecommendationsProps> = ({ onQuickAdd }) => {
  const [activeTab, setActiveTab] = useState<'mf' | 'etf' | 'mediclaim'>('mf');

  // ── Mutual Funds Form State ──
  const [mfAmount, setMfAmount] = useState<number>(10000);
  const [mfDuration, setMfDuration] = useState<number>(5);
  const [mfRisk, setMfRisk] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [mfType, setMfType] = useState<'SIP' | 'Lump Sum'>('SIP');
  const [mfResults, setMfResults] = useState<MutualFundRecommendation[]>([]);
  const [mfLoading, setMfLoading] = useState<boolean>(false);
  const [mfError, setMfError] = useState<string | null>(null);

  // ── ETF Form State ──
  const [etfAmount, setEtfAmount] = useState<number>(25000);
  const [etfHorizon, setEtfHorizon] = useState<number>(3);
  const [etfRisk, setEtfRisk] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [etfAssetPref, setEtfAssetPref] = useState<string>('All / Any');
  const [etfGoal, setEtfGoal] = useState<string>('Balanced Wealth Creation');
  const [etfResults, setEtfResults] = useState<ETFRecommendation[]>([]);
  const [etfLoading, setEtfLoading] = useState<boolean>(false);
  const [etfError, setEtfError] = useState<string | null>(null);

  // ── Mediclaim Form State ──
  const [medAge, setMedAge] = useState<number>(30);
  const [medIncome, setMedIncome] = useState<number>(800000);
  const [medFamilySize, setMedFamilySize] = useState<number>(3);
  const [medCoverage, setMedCoverage] = useState<number>(1000000);
  const [medBudget, setMedBudget] = useState<number>(15000);
  const [medResults, setMedResults] = useState<MediclaimRecommendation[]>([]);
  const [medLoading, setMedLoading] = useState<boolean>(false);
  const [medError, setMedError] = useState<string | null>(null);

  const [addedItem, setAddedItem] = useState<string | null>(null);

  const handleFetchMF = async (e: React.FormEvent) => {
    e.preventDefault();
    setMfLoading(true);
    setMfError(null);
    try {
      const data = await investmentApi.recommendMutualFunds({
        amount: Number(mfAmount),
        duration_years: Number(mfDuration),
        risk_preference: mfRisk,
        investment_type: mfType,
        top_n: 5,
      });
      setMfResults(data);
    } catch (err: any) {
      setMfError(err.response?.data?.message || err.message || 'Failed to fetch recommendations');
    } finally {
      setMfLoading(false);
    }
  };

  const handleFetchETF = async (e: React.FormEvent) => {
    e.preventDefault();
    setEtfLoading(true);
    setEtfError(null);
    try {
      const data = await investmentApi.recommendETFs({
        amount: Number(etfAmount),
        horizon_years: Number(etfHorizon),
        risk_tolerance: etfRisk,
        asset_preference: etfAssetPref,
        investment_goal: etfGoal,
        top_n: 5,
      });
      setEtfResults(data);
    } catch (err: any) {
      setEtfError(err.response?.data?.message || err.message || 'Failed to fetch recommendations');
    } finally {
      setEtfLoading(false);
    }
  };

  const handleFetchMediclaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setMedLoading(true);
    setMedError(null);
    try {
      const data = await investmentApi.recommendMediclaim({
        age: Number(medAge),
        income: Number(medIncome),
        family_size: Number(medFamilySize),
        required_coverage: Number(medCoverage),
        budget: Number(medBudget),
        top_n: 5,
      });
      setMedResults(data);
    } catch (err: any) {
      setMedError(err.response?.data?.message || err.message || 'Failed to fetch recommendations');
    } finally {
      setMedLoading(false);
    }
  };

  const triggerQuickAdd = (name: string, type: string, amount: number) => {
    if (onQuickAdd) {
      onQuickAdd({ name, type, amount });
      setAddedItem(name);
      setTimeout(() => setAddedItem(null), 2500);
    }
  };

  return (
    <div className="inv-glass-panel inv-animate-fade-up" style={{ padding: '32px', marginBottom: '32px' }}>
      {/* Section Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '28px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span style={{ 
              display: 'inline-flex', 
              alignItems: 'center', 
              gap: '6px', 
              background: 'rgba(201, 164, 108, 0.12)', 
              color: 'var(--accent-gold)', 
              border: '1px solid rgba(201, 164, 108, 0.25)',
              padding: '3px 10px', 
              borderRadius: '20px', 
              fontSize: '0.72rem', 
              letterSpacing: '0.08em',
              fontWeight: 600
            }}>
              <Sparkles size={13} /> FINWISE AI MODELS
            </span>
          </div>
          <h2 style={{ fontFamily: 'var(--font-primary)', fontSize: '1.6rem', margin: '0 0 6px 0', letterSpacing: '0.04em' }}>
            AI-POWERED RECOMMENDATIONS
          </h2>
          <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.875rem' }}>
            Machine learning models evaluate historical volatility, risk profiles, and live catalogs to surface optimal assets.
          </p>
        </div>

        {/* Tab Navigation */}
        <div style={{ 
          display: 'flex', 
          background: 'rgba(255, 255, 255, 0.03)', 
          border: '1px solid rgba(255, 255, 255, 0.08)', 
          borderRadius: '8px', 
          padding: '4px' 
        }}>
          <button
            onClick={() => setActiveTab('mf')}
            style={{
              background: activeTab === 'mf' ? 'var(--accent-gold)' : 'transparent',
              color: activeTab === 'mf' ? '#000' : 'var(--text-secondary)',
              border: 'none',
              borderRadius: '6px',
              padding: '8px 18px',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <TrendingUp size={15} /> Mutual Funds
          </button>
          <button
            onClick={() => setActiveTab('etf')}
            style={{
              background: activeTab === 'etf' ? 'var(--accent-gold)' : 'transparent',
              color: activeTab === 'etf' ? '#000' : 'var(--text-secondary)',
              border: 'none',
              borderRadius: '6px',
              padding: '8px 18px',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <BarChart3 size={15} /> ETFs
          </button>
          <button
            onClick={() => setActiveTab('mediclaim')}
            style={{
              background: activeTab === 'mediclaim' ? 'var(--accent-gold)' : 'transparent',
              color: activeTab === 'mediclaim' ? '#000' : 'var(--text-secondary)',
              border: 'none',
              borderRadius: '6px',
              padding: '8px 18px',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Shield size={15} /> Mediclaim
          </button>
        </div>
      </div>

      {/* ── TAB 1: MUTUAL FUNDS ─────────────────────────────────────────────── */}
      {activeTab === 'mf' && (
        <div>
          <form onSubmit={handleFetchMF} style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
            gap: '16px', 
            background: 'rgba(0, 0, 0, 0.3)', 
            padding: '20px', 
            borderRadius: '12px',
            border: '1px solid rgba(255, 255, 255, 0.05)',
            marginBottom: '28px'
          }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '6px', letterSpacing: '0.05em' }}>
                INVESTMENT AMOUNT (₹)
              </label>
              <input
                type="number"
                min="500"
                step="500"
                value={mfAmount}
                onChange={(e) => setMfAmount(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#fff',
                  borderRadius: '6px',
                  fontFamily: 'var(--font-secondary)',
                  fontSize: '0.9rem'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '6px', letterSpacing: '0.05em' }}>
                HORIZON (YEARS: {mfDuration})
              </label>
              <input
                type="range"
                min="1"
                max="15"
                value={mfDuration}
                onChange={(e) => setMfDuration(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent-gold)', marginTop: '8px' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                <span>1 Yr</span>
                <span>5 Yrs</span>
                <span>15 Yrs</span>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '6px', letterSpacing: '0.05em' }}>
                RISK APPETITE
              </label>
              <select
                value={mfRisk}
                onChange={(e) => setMfRisk(e.target.value as any)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: '#161616',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#fff',
                  borderRadius: '6px',
                  fontSize: '0.9rem'
                }}
              >
                <option value="Low">Low (Conservative)</option>
                <option value="Medium">Medium (Balanced)</option>
                <option value="High">High (Aggressive)</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '6px', letterSpacing: '0.05em' }}>
                MODE
              </label>
              <select
                value={mfType}
                onChange={(e) => setMfType(e.target.value as any)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: '#161616',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#fff',
                  borderRadius: '6px',
                  fontSize: '0.9rem'
                }}
              >
                <option value="SIP">Monthly SIP</option>
                <option value="Lump Sum">Lump Sum</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button
                type="submit"
                disabled={mfLoading}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: 'var(--accent-gold)',
                  color: '#000',
                  border: 'none',
                  borderRadius: '6px',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  letterSpacing: '0.05em',
                  cursor: mfLoading ? 'not-allowed' : 'pointer',
                  opacity: mfLoading ? 0.7 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  transition: 'all 0.2s'
                }}
              >
                {mfLoading ? 'Evaluating Catalog...' : <><Sparkles size={16} /> GENERATE RECOMMENDATIONS</>}
              </button>
            </div>
          </form>

          {mfError && (
            <div style={{ padding: '14px 18px', background: 'rgba(231, 76, 60, 0.1)', border: '1px solid rgba(231, 76, 60, 0.3)', borderRadius: '8px', color: '#ff6b6b', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <AlertTriangle size={18} /> {mfError}
            </div>
          )}

          {mfResults.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {mfResults.map((fund) => (
                <div
                  key={fund.scheme_code}
                  style={{
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid rgba(255, 255, 255, 0.07)',
                    borderRadius: '12px',
                    padding: '20px',
                    transition: 'all 0.2s ease',
                    position: 'relative'
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'rgba(201, 164, 108, 0.4)')}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.07)')}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span style={{ 
                          background: 'rgba(201, 164, 108, 0.2)', 
                          color: 'var(--accent-gold)', 
                          borderRadius: '4px', 
                          padding: '2px 8px', 
                          fontSize: '0.72rem', 
                          fontWeight: 700 
                        }}>
                          #{fund.rank} MATCH
                        </span>
                        <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>{fund.broad_category}</span>
                        <span style={{ 
                          color: fund.fund_risk_level === 'High' ? 'var(--accent-coral)' : fund.fund_risk_level === 'Low' ? 'var(--text-positive)' : 'var(--accent-gold)', 
                          fontSize: '0.75rem',
                          fontWeight: 500
                        }}>
                          • {fund.fund_risk_level} Risk
                        </span>
                      </div>
                      <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#fff', fontWeight: 500 }}>
                        {fund.scheme_name}
                      </h3>
                    </div>

                    <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', letterSpacing: '0.06em' }}>MATCH SCORE</div>
                        <div style={{ color: 'var(--accent-gold)', fontFamily: 'var(--font-primary)', fontSize: '1.4rem' }}>
                          {fund.suitability_score}%
                        </div>
                      </div>
                      {onQuickAdd && (
                        <button
                          onClick={() => triggerQuickAdd(fund.scheme_name, 'MUTUAL_FUND', mfAmount)}
                          style={{
                            background: addedItem === fund.scheme_name ? 'rgba(46, 204, 113, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                            color: addedItem === fund.scheme_name ? 'var(--text-positive)' : '#fff',
                            border: '1px solid',
                            borderColor: addedItem === fund.scheme_name ? 'rgba(46, 204, 113, 0.4)' : 'rgba(255, 255, 255, 0.15)',
                            padding: '8px 14px',
                            borderRadius: '6px',
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            transition: 'all 0.2s'
                          }}
                        >
                          {addedItem === fund.scheme_name ? <><Check size={14} /> Added</> : <><PlusCircle size={14} /> Quick Add</>}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Fund Metrics Badges */}
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', 
                    gap: '10px', 
                    background: 'rgba(0, 0, 0, 0.25)', 
                    padding: '12px', 
                    borderRadius: '8px', 
                    marginBottom: '12px' 
                  }}>
                    <div>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', display: 'block' }}>LATEST NAV</span>
                      <span style={{ fontSize: '0.9rem', color: '#fff', fontWeight: 600 }}>₹{fund.latest_nav.toFixed(2)}</span>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', display: 'block' }}>1-YR RETURN</span>
                      <span style={{ fontSize: '0.9rem', color: fund.return_1y >= 0 ? 'var(--text-positive)' : 'var(--accent-coral)', fontWeight: 600 }}>
                        {fund.return_1y >= 0 ? '+' : ''}{fund.return_1y}%
                      </span>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', display: 'block' }}>3-YR CAGR</span>
                      <span style={{ fontSize: '0.9rem', color: fund.return_3y >= 0 ? 'var(--text-positive)' : 'var(--accent-coral)', fontWeight: 600 }}>
                        {fund.return_3y >= 0 ? '+' : ''}{fund.return_3y}%
                      </span>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', display: 'block' }}>VOLATILITY</span>
                      <span style={{ fontSize: '0.9rem', color: '#fff', fontWeight: 600 }}>{fund.volatility}%</span>
                    </div>
                  </div>

                  {/* AI Rationale */}
                  <div style={{ fontSize: '0.82rem', color: 'rgba(255, 255, 255, 0.75)', lineHeight: 1.5, display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                    <Info size={15} color="var(--accent-gold)" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>{fund.recommendation_reason}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            !mfLoading && (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)' }}>
                <TrendingUp size={36} color="var(--accent-gold)" style={{ opacity: 0.5, marginBottom: '12px' }} />
                <p style={{ margin: 0, fontSize: '0.9rem' }}>
                  Adjust your parameters above and click <strong>Generate Recommendations</strong> to run the Random Forest fund selection model.
                </p>
              </div>
            )
          )}
        </div>
      )}

      {/* ── TAB 2: ETFS ─────────────────────────────────────────────────────── */}
      {activeTab === 'etf' && (
        <div>
          <form onSubmit={handleFetchETF} style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', 
            gap: '16px', 
            background: 'rgba(0, 0, 0, 0.3)', 
            padding: '20px', 
            borderRadius: '12px',
            border: '1px solid rgba(255, 255, 255, 0.05)',
            marginBottom: '28px'
          }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '6px', letterSpacing: '0.05em' }}>
                INVESTMENT AMOUNT (₹)
              </label>
              <input
                type="number"
                min="1000"
                step="1000"
                value={etfAmount}
                onChange={(e) => setEtfAmount(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#fff',
                  borderRadius: '6px',
                  fontSize: '0.9rem'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '6px', letterSpacing: '0.05em' }}>
                HORIZON (YEARS: {etfHorizon})
              </label>
              <input
                type="range"
                min="1"
                max="15"
                value={etfHorizon}
                onChange={(e) => setEtfHorizon(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent-gold)', marginTop: '8px' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                <span>1 Yr</span>
                <span>5 Yrs</span>
                <span>15 Yrs</span>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '6px', letterSpacing: '0.05em' }}>
                RISK TOLERANCE
              </label>
              <select
                value={etfRisk}
                onChange={(e) => setEtfRisk(e.target.value as any)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: '#161616',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#fff',
                  borderRadius: '6px',
                  fontSize: '0.9rem'
                }}
              >
                <option value="Low">Low Risk</option>
                <option value="Medium">Medium Risk</option>
                <option value="High">High Risk</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '6px', letterSpacing: '0.05em' }}>
                ASSET PREFERENCE
              </label>
              <select
                value={etfAssetPref}
                onChange={(e) => setEtfAssetPref(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: '#161616',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#fff',
                  borderRadius: '6px',
                  fontSize: '0.9rem'
                }}
              >
                <option value="All / Any">All / Any Asset Class</option>
                <option value="Index Broad Market">Index Broad Market</option>
                <option value="Sectoral Equity">Sectoral Equity</option>
                <option value="Commodity">Commodity (Gold / Silver)</option>
                <option value="Debt / Liquid">Debt / Liquid Sovereign</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '6px', letterSpacing: '0.05em' }}>
                INVESTMENT GOAL
              </label>
              <select
                value={etfGoal}
                onChange={(e) => setEtfGoal(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: '#161616',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#fff',
                  borderRadius: '6px',
                  fontSize: '0.9rem'
                }}
              >
                <option value="Balanced Wealth Creation">Balanced Wealth Creation</option>
                <option value="Aggressive Growth">Aggressive Growth</option>
                <option value="Capital Preservation">Capital Preservation</option>
                <option value="Inflation Hedge">Inflation Hedge</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button
                type="submit"
                disabled={etfLoading}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: 'var(--accent-gold)',
                  color: '#000',
                  border: 'none',
                  borderRadius: '6px',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  letterSpacing: '0.05em',
                  cursor: etfLoading ? 'not-allowed' : 'pointer',
                  opacity: etfLoading ? 0.7 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                {etfLoading ? 'Ranking ETFs...' : <><Sparkles size={16} /> RECOMMEND ETFS</>}
              </button>
            </div>
          </form>

          {etfError && (
            <div style={{ padding: '14px 18px', background: 'rgba(231, 76, 60, 0.1)', border: '1px solid rgba(231, 76, 60, 0.3)', borderRadius: '8px', color: '#ff6b6b', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <AlertTriangle size={18} /> {etfError}
            </div>
          )}

          {etfResults.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {etfResults.map((etf) => (
                <div
                  key={etf.ticker}
                  style={{
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid rgba(255, 255, 255, 0.07)',
                    borderRadius: '12px',
                    padding: '20px',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'rgba(201, 164, 108, 0.4)')}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.07)')}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span style={{ 
                          background: 'rgba(201, 164, 108, 0.2)', 
                          color: 'var(--accent-gold)', 
                          borderRadius: '4px', 
                          padding: '2px 8px', 
                          fontSize: '0.72rem', 
                          fontWeight: 700 
                        }}>
                          #{etf.rank} MATCH
                        </span>
                        <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>{etf.category}</span>
                        <span style={{ 
                          color: etf.risk_level === 'High' ? 'var(--accent-coral)' : etf.risk_level === 'Low' ? 'var(--text-positive)' : 'var(--accent-gold)', 
                          fontSize: '0.75rem',
                          fontWeight: 500
                        }}>
                          • {etf.risk_level} Risk
                        </span>
                      </div>
                      <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#fff', fontWeight: 500 }}>
                        <span style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>{etf.ticker}</span> — {etf.etf_name}
                      </h3>
                    </div>

                    <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', letterSpacing: '0.06em' }}>MATCH SCORE</div>
                        <div style={{ color: 'var(--accent-gold)', fontFamily: 'var(--font-primary)', fontSize: '1.4rem' }}>
                          {etf.suitability_score}%
                        </div>
                      </div>
                      {onQuickAdd && (
                        <button
                          onClick={() => triggerQuickAdd(etf.ticker, 'ETF', etfAmount)}
                          style={{
                            background: addedItem === etf.ticker ? 'rgba(46, 204, 113, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                            color: addedItem === etf.ticker ? 'var(--text-positive)' : '#fff',
                            border: '1px solid',
                            borderColor: addedItem === etf.ticker ? 'rgba(46, 204, 113, 0.4)' : 'rgba(255, 255, 255, 0.15)',
                            padding: '8px 14px',
                            borderRadius: '6px',
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            transition: 'all 0.2s'
                          }}
                        >
                          {addedItem === etf.ticker ? <><Check size={14} /> Added</> : <><PlusCircle size={14} /> Quick Add</>}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* ETF Metric Badges */}
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', 
                    gap: '10px', 
                    background: 'rgba(0, 0, 0, 0.25)', 
                    padding: '12px', 
                    borderRadius: '8px', 
                    marginBottom: '12px' 
                  }}>
                    <div>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', display: 'block' }}>PRICE (CMP)</span>
                      <span style={{ fontSize: '0.9rem', color: '#fff', fontWeight: 600 }}>₹{etf.latest_price.toFixed(2)}</span>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', display: 'block' }}>1-YR RETURN</span>
                      <span style={{ fontSize: '0.9rem', color: etf.return_1y >= 0 ? 'var(--text-positive)' : 'var(--accent-coral)', fontWeight: 600 }}>
                        {etf.return_1y >= 0 ? '+' : ''}{etf.return_1y}%
                      </span>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', display: 'block' }}>VOLATILITY</span>
                      <span style={{ fontSize: '0.9rem', color: '#fff', fontWeight: 600 }}>{etf.volatility}%</span>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', display: 'block' }}>SHARPE RATIO</span>
                      <span style={{ fontSize: '0.9rem', color: '#fff', fontWeight: 600 }}>{etf.sharpe_ratio.toFixed(2)}</span>
                    </div>
                  </div>

                  <div style={{ fontSize: '0.82rem', color: 'rgba(255, 255, 255, 0.75)', lineHeight: 1.5, display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                    <Info size={15} color="var(--accent-gold)" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>{etf.recommendation_reason}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            !etfLoading && (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)' }}>
                <BarChart3 size={36} color="var(--accent-gold)" style={{ opacity: 0.5, marginBottom: '12px' }} />
                <p style={{ margin: 0, fontSize: '0.9rem' }}>
                  Select your ETF asset preferences and risk tolerance above to discover ranked exchange-traded funds.
                </p>
              </div>
            )
          )}
        </div>
      )}

      {/* ── TAB 3: MEDICLAIM ─────────────────────────────────────────────────── */}
      {activeTab === 'mediclaim' && (
        <div>
          <form onSubmit={handleFetchMediclaim} style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', 
            gap: '16px', 
            background: 'rgba(0, 0, 0, 0.3)', 
            padding: '20px', 
            borderRadius: '12px',
            border: '1px solid rgba(255, 255, 255, 0.05)',
            marginBottom: '28px'
          }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '6px', letterSpacing: '0.05em' }}>
                PRIMARY APPLICANT AGE
              </label>
              <input
                type="number"
                min="18"
                max="85"
                value={medAge}
                onChange={(e) => setMedAge(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#fff',
                  borderRadius: '6px',
                  fontSize: '0.9rem'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '6px', letterSpacing: '0.05em' }}>
                ANNUAL INCOME (₹)
              </label>
              <input
                type="number"
                min="100000"
                step="50000"
                value={medIncome}
                onChange={(e) => setMedIncome(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#fff',
                  borderRadius: '6px',
                  fontSize: '0.9rem'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '6px', letterSpacing: '0.05em' }}>
                FAMILY MEMBERS
              </label>
              <input
                type="number"
                min="1"
                max="10"
                value={medFamilySize}
                onChange={(e) => setMedFamilySize(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#fff',
                  borderRadius: '6px',
                  fontSize: '0.9rem'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '6px', letterSpacing: '0.05em' }}>
                REQUIRED SUM INSURED (₹)
              </label>
              <input
                type="number"
                min="300000"
                step="100000"
                value={medCoverage}
                onChange={(e) => setMedCoverage(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#fff',
                  borderRadius: '6px',
                  fontSize: '0.9rem'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '6px', letterSpacing: '0.05em' }}>
                ANNUAL BUDGET (₹)
              </label>
              <input
                type="number"
                min="2000"
                step="1000"
                value={medBudget}
                onChange={(e) => setMedBudget(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#fff',
                  borderRadius: '6px',
                  fontSize: '0.9rem'
                }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button
                type="submit"
                disabled={medLoading}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: 'var(--accent-gold)',
                  color: '#000',
                  border: 'none',
                  borderRadius: '6px',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  letterSpacing: '0.05em',
                  cursor: medLoading ? 'not-allowed' : 'pointer',
                  opacity: medLoading ? 0.7 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                {medLoading ? 'Screening Policies...' : <><Sparkles size={16} /> SCREEN MEDICLAIM</>}
              </button>
            </div>
          </form>

          {medError && (
            <div style={{ padding: '14px 18px', background: 'rgba(231, 76, 60, 0.1)', border: '1px solid rgba(231, 76, 60, 0.3)', borderRadius: '8px', color: '#ff6b6b', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <AlertTriangle size={18} /> {medError}
            </div>
          )}

          {medResults.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {medResults.map((plan) => (
                <div
                  key={`${plan.insurance_company}-${plan.plan_name}`}
                  style={{
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid rgba(255, 255, 255, 0.07)',
                    borderRadius: '12px',
                    padding: '20px',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'rgba(201, 164, 108, 0.4)')}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.07)')}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span style={{ 
                          background: 'rgba(201, 164, 108, 0.2)', 
                          color: 'var(--accent-gold)', 
                          borderRadius: '4px', 
                          padding: '2px 8px', 
                          fontSize: '0.72rem', 
                          fontWeight: 700 
                        }}>
                          #{plan.rank} RANK
                        </span>
                        <span style={{ 
                          background: plan.recommendation === 'Recommended' ? 'rgba(46, 204, 113, 0.15)' : 'rgba(231, 76, 60, 0.15)',
                          color: plan.recommendation === 'Recommended' ? 'var(--text-positive)' : 'var(--accent-coral)',
                          borderRadius: '4px',
                          padding: '2px 8px',
                          fontSize: '0.72rem',
                          fontWeight: 600
                        }}>
                          {plan.recommendation.toUpperCase()}
                        </span>
                        <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                          {plan.insurance_company}
                        </span>
                      </div>
                      <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#fff', fontWeight: 500 }}>
                        {plan.plan_name}
                      </h3>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', letterSpacing: '0.06em' }}>POLICY FIT SCORE</div>
                      <div style={{ color: 'var(--accent-gold)', fontFamily: 'var(--font-primary)', fontSize: '1.4rem' }}>
                        {plan.recommendation_score} <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>/ 100</span>
                      </div>
                    </div>
                  </div>

                  {/* Plan Features & Badges */}
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', 
                    gap: '10px', 
                    background: 'rgba(0, 0, 0, 0.25)', 
                    padding: '12px', 
                    borderRadius: '8px', 
                    marginBottom: '12px' 
                  }}>
                    <div>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', display: 'block' }}>PREMIUM RANGE</span>
                      <span style={{ fontSize: '0.85rem', color: '#fff', fontWeight: 600 }}>{plan.estimated_premium_range}</span>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', display: 'block' }}>SUM INSURED</span>
                      <span style={{ fontSize: '0.85rem', color: '#fff', fontWeight: 600 }}>Up to ₹{(plan.max_coverage / 100000).toFixed(0)} Lakhs</span>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', display: 'block' }}>CASHLESS HOSPITALS</span>
                      <span style={{ fontSize: '0.85rem', color: 'var(--accent-gold)', fontWeight: 600 }}>{plan.network_hospitals.toLocaleString()}+</span>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', display: 'block' }}>BUDGET AFFORDABILITY</span>
                      <span style={{ 
                        fontSize: '0.85rem', 
                        fontWeight: 600, 
                        color: plan.is_affordable ? 'var(--text-positive)' : 'var(--accent-coral)' 
                      }}>
                        {plan.is_affordable ? '✓ Within Budget' : '⚠ Exceeds Budget'}
                      </span>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', display: 'block' }}>AI CONFIDENCE</span>
                      <span style={{ fontSize: '0.85rem', color: '#fff', fontWeight: 600 }}>{plan.confidence_percent}%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            !medLoading && (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)' }}>
                <Shield size={36} color="var(--accent-gold)" style={{ opacity: 0.5, marginBottom: '12px' }} />
                <p style={{ margin: 0, fontSize: '0.9rem' }}>
                  Input your age, annual income, and family size above to evaluate and rank all top health policies.
                </p>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
};
