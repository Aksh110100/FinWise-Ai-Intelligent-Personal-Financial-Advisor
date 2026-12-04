import React, { useState, useRef, useEffect } from 'react';
import { FileDown, FileSpreadsheet, Calendar, Printer } from 'lucide-react';
import { useReportContext, ReportTypeFilter } from '../../contexts/ReportContext';

interface CustomDropdownProps {
  value: string;
  options: { label: string; value: string }[];
  onChange: (value: string) => void;
}

const CustomDropdown: React.FC<CustomDropdownProps> = ({ value, options, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const selectedLabel = options.find((o) => o.value === value)?.label || value;

  return (
    <div className={`custom-dropdown-container ${isOpen ? 'open' : ''}`} ref={dropdownRef}>
      <button type="button" className="custom-dropdown-trigger" onClick={() => setIsOpen(!isOpen)}>
        <span>{selectedLabel}</span>
        <span className="custom-dropdown-arrow">▼</span>
      </button>
      {isOpen && (
        <div className="custom-dropdown-menu">
          {options.map((opt) => (
            <div
              key={opt.value}
              className={`custom-dropdown-item ${opt.value === value ? 'active' : ''}`}
              onClick={() => {
                onChange(opt.value);
                setIsOpen(false);
              }}
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const TIMEFRAME_PILLS = ['Last 1 Month', 'Last 3 Months', 'Last 6 Months', 'Custom Date Range'];

export const ReportControls: React.FC = () => {
  const {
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
    downloadPDF,
    downloadCSV,
    downloading,
    exportingCSV,
  } = useReportContext();

  const reportTypeOptions: { label: string; value: ReportTypeFilter }[] = [
    { label: 'Full Financial Report', value: 'Full Financial Report' },
    { label: 'Expense & Budget Summary', value: 'Expense & Budget Summary' },
    { label: 'Goals & Investment Report', value: 'Goals & Investment Report' },
  ];

  const compareOptions = [
    { label: 'Compare: Previous Period', value: 'Previous Period' },
    { label: 'Compare: Previous Month', value: 'Previous Month' },
    { label: 'Compare: Previous Year', value: 'Previous Year' },
    { label: 'Compare: None', value: 'None' },
  ];

  return (
    <div className="report-controls-bar">
      <div className="report-controls-top-row">
        <div className="report-timeframe-pills" role="group" aria-label="Timeframe filter">
          {TIMEFRAME_PILLS.map((tf) => {
            const active = period === tf || (tf === 'Last 1 Month' && period === 'This Month');
            return (
              <button
                key={tf}
                type="button"
                className={`report-pill-btn ${active ? 'active' : ''}`}
                onClick={() => setPeriod(tf)}
              >
                {tf}
              </button>
            );
          })}
        </div>

        <div className="report-export-actions">
          <button
            type="button"
            className="btn-secondary report-export-btn"
            onClick={() => window.print()}
            title="Print formatted view"
          >
            <Printer size={16} /> PRINT
          </button>
          <button
            type="button"
            className="btn-secondary report-export-btn"
            onClick={downloadCSV}
            disabled={exportingCSV}
          >
            <FileSpreadsheet size={16} /> {exportingCSV ? 'EXPORTING...' : 'EXPORT CSV'}
          </button>
          <button
            type="button"
            className="btn-primary report-export-btn"
            onClick={downloadPDF}
            disabled={downloading}
          >
            <FileDown size={16} /> {downloading ? 'EXPORTING...' : 'EXPORT PDF'}
          </button>
        </div>
      </div>

      <div className="report-control-group">
        <CustomDropdown
          value={reportType}
          options={reportTypeOptions}
          onChange={(v) => setReportType(v as ReportTypeFilter)}
        />
        <CustomDropdown value={compare} options={compareOptions} onChange={setCompare} />

        {period === 'Custom Date Range' && (
          <div className="report-custom-dates">
            <div className="report-date-field">
              <Calendar size={14} color="#D4AF37" />
              <label htmlFor="report-start-date">FROM</label>
              <input
                id="report-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="report-date-field">
              <Calendar size={14} color="#D4AF37" />
              <label htmlFor="report-end-date">TO</label>
              <input
                id="report-end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
