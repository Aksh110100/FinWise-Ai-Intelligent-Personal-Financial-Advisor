import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { apiClient } from '../api/client';

export type ReportTypeFilter =
  | 'Full Financial Report'
  | 'Expense & Budget Summary'
  | 'Goals & Investment Report';

interface ReportContextType {
  snapshot: any | null;
  loading: boolean;
  error: string | null;
  period: string;
  setPeriod: (period: string) => void;
  compare: string;
  setCompare: (compare: string) => void;
  startDate: string;
  setStartDate: (date: string) => void;
  endDate: string;
  setEndDate: (date: string) => void;
  reportType: ReportTypeFilter;
  setReportType: (type: ReportTypeFilter) => void;
  fetchReport: () => void;
  downloadPDF: () => Promise<void>;
  downloadCSV: () => Promise<void>;
  downloading: boolean;
  exportingCSV: boolean;
}

const ReportContext = createContext<ReportContextType | undefined>(undefined);

function getDefaultCustomDates() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  const start = new Date(Date.UTC(y, Math.max(0, m - 4), 1)).toISOString().slice(0, 10);
  const end = new Date(Date.UTC(y, m + 1, 0)).toISOString().slice(0, 10);
  return { start, end };
}

export const ReportProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const defaults = getDefaultCustomDates();
  const [snapshot, setSnapshot] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [downloading, setDownloading] = useState<boolean>(false);
  const [exportingCSV, setExportingCSV] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<string>('Last 6 Months');
  const [compare, setCompare] = useState<string>('Previous Period');
  const [startDate, setStartDate] = useState<string>(defaults.start);
  const [endDate, setEndDate] = useState<string>(defaults.end);
  const [reportType, setReportType] = useState<ReportTypeFilter>('Full Financial Report');

  const buildQueryParams = useCallback(() => {
    const params: Record<string, string> = { period, comparison: compare };
    if (period === 'Custom Date Range' && startDate && endDate) {
      params.startDate = startDate;
      params.endDate = endDate;
    }
    return params;
  }, [period, compare, startDate, endDate]);

  const fetchReport = useCallback(async () => {
    if (period === 'Custom Date Range' && (!startDate || !endDate || startDate > endDate)) {
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient.get('/reports/overview', { params: buildQueryParams() });
      if (res.data.success) {
        setSnapshot(res.data.data);
      } else {
        setError(res.data.message || 'Failed to fetch report');
      }
    } catch (err: any) {
      console.error('Failed to fetch report snapshot:', err);
      setError(err.response?.data?.message || 'Unable to load financial report. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [period, startDate, endDate, buildQueryParams]);

  const downloadPDF = async () => {
    try {
      setDownloading(true);
      const res = await apiClient.get('/reports/overview/pdf', {
        params: buildQueryParams(),
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const slug = period.toLowerCase().replace(/\s+/g, '-');
      link.href = url;
      link.setAttribute('download', `FinWise-AI-Financial-Report-${slug}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error('Failed to download report PDF:', err);
      setError(err.message || 'Failed to download financial report PDF.');
    } finally {
      setDownloading(false);
    }
  };

  const downloadCSV = async () => {
    try {
      setExportingCSV(true);
      const res = await apiClient.get('/reports/overview/csv', {
        params: buildQueryParams(),
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const slug = period.toLowerCase().replace(/\s+/g, '-');
      link.href = url;
      link.setAttribute('download', `FinWise-AI-Financial-Report-${slug}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error('Failed to download report CSV:', err);
      setError(err.message || 'Failed to export financial CSV.');
    } finally {
      setExportingCSV(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  useEffect(() => {
    const handleSync = () => {
      fetchReport();
    };
    const events = [
      'expenseAdded',
      'expenseUpdated',
      'expenseDeleted',
      'incomeAdded',
      'incomeUpdated',
      'incomeDeleted',
      'savingAdded',
      'goalAdded',
      'investmentAdded',
      'investmentUpdated',
      'investmentDeleted',
      'investmentPlanAdded',
    ];
    events.forEach((evt) => window.addEventListener(evt, handleSync));
    return () => {
      events.forEach((evt) => window.removeEventListener(evt, handleSync));
    };
  }, [fetchReport]);

  return (
    <ReportContext.Provider
      value={{
        snapshot,
        loading,
        error,
        period,
        setPeriod,
        compare,
        setCompare,
        startDate,
        setStartDate,
        endDate,
        setEndDate,
        reportType,
        setReportType,
        fetchReport,
        downloadPDF,
        downloadCSV,
        downloading,
        exportingCSV,
      }}
    >
      {children}
    </ReportContext.Provider>
  );
};

export const useReportContext = () => {
  const context = useContext(ReportContext);
  if (context === undefined) {
    throw new Error('useReportContext must be used within a ReportProvider');
  }
  return context;
};
