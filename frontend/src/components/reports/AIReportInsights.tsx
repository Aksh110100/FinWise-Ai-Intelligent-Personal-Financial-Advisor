import React from 'react';
import { Sparkles, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useReportContext } from '../../contexts/ReportContext';

export const AIReportInsights: React.FC = () => {
  const { snapshot, loading } = useReportContext();
  const navigate = useNavigate();

  const insights: string[] = snapshot?.aiInsights || [];

  return (
    <div className="report-section-card highlight-card report-ai-card">
      <div className="report-ai-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Sparkles size={18} color="#D4AF37" />
          <h3 className="report-section-title" style={{ marginBottom: 0, color: '#D4AF37' }}>
            FINWISE AI NOTICED
          </h3>
        </div>
        <button type="button" className="btn-secondary" onClick={() => navigate('/advisor')}>
          ASK AI ADVISOR <ArrowRight size={15} />
        </button>
      </div>

      {loading || !snapshot ? (
        <div style={{ color: '#8A8A8A', padding: '1rem 0' }}>Generating financial insights...</div>
      ) : insights.length === 0 ? (
        <div style={{ color: '#8A8A8A', padding: '1rem 0' }}>
          Add more transactions, budgets, or goals to unlock tailored recommendations.
        </div>
      ) : (
        <ul className="report-ai-insights-list">
          {insights.map((tip, idx) => (
            <li key={idx} className="report-ai-insight-item">
              <span className="report-ai-bullet" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
