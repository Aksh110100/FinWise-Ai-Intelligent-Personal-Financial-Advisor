import React from 'react';
import { getPeriodHeaderLabels, getTimeGreeting } from '../../utils/auth';

interface DashboardHeaderProps {
  userName: string;
  summaryRange?: string;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  userName,
  summaryRange = 'THIS_MONTH',
}) => {
  const greeting = getTimeGreeting();
  const displayName = (userName || 'User').trim().toUpperCase();
  const { monthLabel, badgeLabel } = getPeriodHeaderLabels(summaryRange);

  return (
    <header className="dashboard-header anim-fade-up delay-1">
      <div className="header-titles">
        <h1 className="header-title">{greeting}, {displayName}.</h1>
        <p className="header-subtitle">FINANCIAL OVERVIEW</p>
        <p className="header-subtext">Your money at a glance.</p>
      </div>
      <div className="header-date">
        <span className="date-month">{monthLabel}</span>
        <span className="date-badge">{badgeLabel}</span>
      </div>
    </header>
  );
};
