import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { settingsAPI } from '../services';
import { toast } from 'react-toastify';
import { FiFile, FiFileText, FiCalendar, FiUsers, FiGrid, FiUser } from 'react-icons/fi';

const Reports = () => {
  const { user, hasRole } = useAuth();
  const [reportType, setReportType] = useState('daily');
  const [viewMode, setViewMode] = useState('single'); // 'single' or 'all'
  const [dailyReport, setDailyReport] = useState(null);
  const [monthlyReport, setMonthlyReport] = useState(null);
  const [allEngineersReports, setAllEngineersReports] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [loading, setLoading] = useState(false);
  const [engineers, setEngineers] = useState([]);
  const [selectedEngineerId, setSelectedEngineerId] = useState(null);

  useEffect(() => {
    if (hasRole(['admin', 'agent'])) {
      fetchEngineers();
    }
  }, [hasRole]);

  useEffect(() => {
    if (viewMode === 'all') {
      fetchAllEngineersReports();
    } else if (reportType === 'daily') {
      fetchDailyReport();
    } else {
      fetchMonthlyReport();
    }
  }, [reportType, selectedDate, selectedYear, selectedMonth, selectedEngineerId, viewMode]);

  const fetchEngineers = async () => {
    try {
      const response = await settingsAPI.getEngineers();
      setEngineers(response.data);
    } catch (error) {
      console.error('Failed to fetch engineers:', error);
    }
  };

  const fetchDailyReport = async () => {
    setLoading(true);
    try {
      const params = { date: selectedDate };
      if (selectedEngineerId) {
        params.engineer_id = selectedEngineerId;
      }
      const response = await settingsAPI.getDailyReport(params);
      setDailyReport(response.data);
    } catch (error) {
      toast.error('Failed to fetch daily report');
    } finally {
      setLoading(false);
    }
  };

  const fetchMonthlyReport = async () => {
    setLoading(true);
    try {
      const params = { year: selectedYear, month: selectedMonth };
      if (selectedEngineerId) {
        params.engineer_id = selectedEngineerId;
      }
      const response = await settingsAPI.getMonthlyReport(params);
      setMonthlyReport(response.data);
    } catch (error) {
      toast.error('Failed to fetch monthly report');
    } finally {
      setLoading(false);
    }
  };

  const fetchAllEngineersReports = async () => {
    setLoading(true);
    try {
      const reports = [];
      for (const eng of engineers) {
        try {
          let params = reportType === 'daily' 
            ? { date: selectedDate, engineer_id: eng.id }
            : { year: selectedYear, month: selectedMonth, engineer_id: eng.id };
          
          const response = reportType === 'daily'
            ? await settingsAPI.getDailyReport(params)
            : await settingsAPI.getMonthlyReport(params);
          
          reports.push(response.data);
        } catch (e) {
          console.error(`Failed to fetch report for ${eng.name}:`, e);
        }
      }
      setAllEngineersReports(reports);
    } catch (error) {
      toast.error('Failed to fetch all engineers reports');
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    let csvContent = '';
    let filename = '';

    if (viewMode === 'all') {
      // Export all engineers report
      filename = `all_engineers_${reportType}_report_${selectedDate || `${selectedYear}-${selectedMonth}`}.csv`;
      csvContent = 'Engineer Name,Created,Resolved,Closed,Open,In Progress\n';
      allEngineersReports.forEach(report => {
        if (reportType === 'daily') {
          csvContent += `${report.engineer_name},${report.tickets_created},${report.tickets_resolved},${report.tickets_closed},${report.tickets_open},${report.tickets_in_progress}\n`;
        } else {
          csvContent += `${report.engineer_name},${report.total_tickets_created},${report.total_tickets_resolved},${report.total_tickets_closed},0,0\n`;
        }
      });
    } else if (reportType === 'daily' && dailyReport) {
      filename = `daily_report_${dailyReport.date}_${dailyReport.engineer_name}.csv`;
      csvContent = 'Metric,Value\n';
      csvContent += `Engineer,${dailyReport.engineer_name}\n`;
      csvContent += `Date,${dailyReport.date}\n`;
      csvContent += `Tickets Created,${dailyReport.tickets_created}\n`;
      csvContent += `Tickets Resolved,${dailyReport.tickets_resolved}\n`;
      csvContent += `Tickets Closed,${dailyReport.tickets_closed}\n`;
      csvContent += `Tickets Open,${dailyReport.tickets_open}\n`;
      csvContent += `Tickets In Progress,${dailyReport.tickets_in_progress}\n`;
      csvContent += `Avg Resolution (hrs),${dailyReport.avg_resolution_time_hours || 0}\n`;
      
      // Add bleached tickets
      csvContent += '\nBleached Tickets:\n';
      csvContent += 'Days Open,Ticket Count\n';
      dailyReport.tickets_bleached_since_days.forEach(item => {
        csvContent += `${item.days},${item.count}\n`;
      });
    } else if (monthlyReport) {
      filename = `monthly_report_${selectedYear}_${selectedMonth}_${monthlyReport.engineer_name}.csv`;
      csvContent = 'Metric,Value\n';
      csvContent += `Engineer,${monthlyReport.engineer_name}\n`;
      csvContent += `Month,${selectedMonth}\n`;
      csvContent += `Year,${selectedYear}\n`;
      csvContent += `Total Created,${monthlyReport.total_tickets_created}\n`;
      csvContent += `Total Resolved,${monthlyReport.total_tickets_resolved}\n`;
      csvContent += `Total Closed,${monthlyReport.total_tickets_closed}\n`;
      
      csvContent += '\nDaily Breakdown:\n';
      csvContent += 'Day,Created,Resolved,Closed\n';
      monthlyReport.daily_breakdown.forEach(day => {
        csvContent += `${day.day},${day.tickets_created},${day.tickets_resolved},${day.tickets_closed}\n`;
      });
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    toast.success('Report exported successfully!');
  };

  const exportToPDF = () => {
    // For PDF export, we'll use a simple approach - print to PDF via browser
    const content = viewMode === 'all' ? allEngineersReports : (reportType === 'daily' ? dailyReport : monthlyReport);
    const printWindow = window.open('', '_blank');
    
    let html = '<html><head><title>Report Export</title>';
    html += '<style>body{font-family:Arial;padding:20px;} table{width:100%;border-collapse:collapse;} th,td{border:1px solid #ddd;padding:8px;text-align:left;} th{background:#00f5ff;color:#000;}</style>';
    html += '</head><body>';
    html += `<h1>${reportType === 'daily' ? 'Daily' : 'Monthly'} Report</h1>`;
    
    if (viewMode === 'all') {
      html += '<table><tr><th>Engineer</th><th>Created</th><th>Resolved</th><th>Closed</th></tr>';
      allEngineersReports.forEach(report => {
        html += `<tr><td>${report.engineer_name}</td><td>${reportType === 'daily' ? report.tickets_created : report.total_tickets_created}</td><td>${reportType === 'daily' ? report.tickets_resolved : report.total_tickets_resolved}</td><td>${reportType === 'daily' ? report.tickets_closed : report.total_tickets_closed}</td></tr>`;
      });
      html += '</table>';
    } else if (dailyReport) {
      html += `<p><strong>Engineer:</strong> ${dailyReport.engineer_name}</p>`;
      html += `<p><strong>Date:</strong> ${dailyReport.date}</p>`;
      html += `<p>Created: ${dailyReport.tickets_created} | Resolved: ${dailyReport.tickets_resolved} | Closed: ${dailyReport.tickets_closed}</p>`;
    } else if (monthlyReport) {
      html += `<p><strong>Engineer:</strong> ${monthlyReport.engineer_name}</p>`;
      html += `<p><strong>Month:</strong> ${selectedMonth}/${selectedYear}</p>`;
      html += `<p>Created: ${monthlyReport.total_tickets_created} | Resolved: ${monthlyReport.total_tickets_resolved} | Closed: ${monthlyReport.total_tickets_closed}</p>`;
    }
    
    html += '</body></html>';
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.print();
    toast.success('PDF print dialog opened. Use "Save as PDF" option.');
  };

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return (
    <div className="container-fluid py-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h2 className="neon-text">📊 Reports</h2>
          {(dailyReport || monthlyReport || allEngineersReports.length > 0) && (
            <div className="d-flex gap-2">
              <button className="btn btn-gaming-secondary" onClick={exportToCSV}>
                <FiFile className="me-2" /> Export CSV
              </button>
              <button className="btn btn-gaming-secondary" onClick={exportToPDF}>
                <FiFileText className="me-2" /> Export PDF
              </button>
            </div>
          )}
        </div>

        {/* Report Type Selection */}
        <div className="gaming-card mb-4">
          <div className="d-flex gap-3 flex-wrap mb-3">
            <button
              className={`btn ${reportType === 'daily' ? 'btn-gaming' : 'btn-gaming-secondary'}`}
              onClick={() => setReportType('daily')}
            >
              📅 Daily Report
            </button>
            <button
              className={`btn ${reportType === 'monthly' ? 'btn-gaming' : 'btn-gaming-secondary'}`}
              onClick={() => setReportType('monthly')}
            >
              📆 Monthly Report
            </button>
          </div>

          <div className="d-flex gap-3 flex-wrap mb-3">
            <button
              className={`btn ${viewMode === 'single' ? 'btn-gaming' : 'btn-gaming-secondary'}`}
              onClick={() => setViewMode('single')}
            >
              <FiUser className="me-2" /> Single Engineer
            </button>
            <button
              className={`btn ${viewMode === 'all' ? 'btn-gaming' : 'btn-gaming-secondary'}`}
              onClick={() => setViewMode('all')}
            >
              <FiUsers className="me-2" /> All Engineers
            </button>
          </div>

          <div className="row mt-4">
            <div className="col-md-4">
              <label className="form-label">Select {reportType === 'daily' ? 'Date' : 'Month'}</label>
              {reportType === 'daily' ? (
                <input
                  type="date"
                  className="gaming-input w-100"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                />
              ) : (
                <div className="d-flex gap-2">
                  <select
                    className="gaming-input"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                  >
                    {months.map((month, index) => (
                      <option key={index + 1} value={index + 1}>{month}</option>
                    ))}
                  </select>
                  <select
                    className="gaming-input"
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                  >
                    {[2023, 2024, 2025, 2026].map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {viewMode === 'single' && hasRole(['admin', 'agent']) && (
              <div className="col-md-4">
                <label className="form-label">Select Engineer (Optional)</label>
                <select
                  className="gaming-input w-100"
                  value={selectedEngineerId || ''}
                  onChange={(e) => setSelectedEngineerId(e.target.value ? parseInt(e.target.value) : null)}
                >
                  <option value="">My Report</option>
                  {engineers.map(eng => (
                    <option key={eng.id} value={eng.id}>{eng.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <div className="text-center py-5">
            <div className="loading-spinner mx-auto"></div>
            <p className="mt-3">Loading report...</p>
          </div>
        ) : (
          <>
            {/* All Engineers Report */}
            {viewMode === 'all' && allEngineersReports.length > 0 && (
              <div className="row">
                <div className="col-12 mb-4">
                  <div className="gaming-card">
                    <h4 className="neon-text mb-3">
                      👥 All Engineers {reportType === 'daily' ? 'Daily' : 'Monthly'} Report - {reportType === 'daily' ? selectedDate : `${months[selectedMonth - 1]} ${selectedYear}`}
                    </h4>
                  </div>
                </div>

                {/* Summary Cards */}
                <div className="col-md-3 mb-3">
                  <div className="stat-card">
                    <div className="stat-value">{allEngineersReports.length}</div>
                    <div className="stat-label">👥 Engineers</div>
                  </div>
                </div>
                <div className="col-md-3 mb-3">
                  <div className="stat-card">
                    <div className="stat-value">
                      {allEngineersReports.reduce((sum, r) => sum + (reportType === 'daily' ? r.tickets_created : r.total_tickets_created), 0)}
                    </div>
                    <div className="stat-label">🎫 Total Created</div>
                  </div>
                </div>
                <div className="col-md-3 mb-3">
                  <div className="stat-card">
                    <div className="stat-value" style={{ color: 'var(--accent-green)' }}>
                      {allEngineersReports.reduce((sum, r) => sum + (reportType === 'daily' ? r.tickets_resolved : r.total_tickets_resolved), 0)}
                    </div>
                    <div className="stat-label">✅ Total Resolved</div>
                  </div>
                </div>
                <div className="col-md-3 mb-3">
                  <div className="stat-card">
                    <div className="stat-value" style={{ color: 'var(--accent-purple)' }}>
                      {allEngineersReports.reduce((sum, r) => sum + (reportType === 'daily' ? r.tickets_closed : r.total_tickets_closed), 0)}
                    </div>
                    <div className="stat-label">🔒 Total Closed</div>
                  </div>
                </div>

                {/* All Engineers Table */}
                <div className="col-12">
                  <div className="gaming-card">
                    <h5 className="mb-3">📊 All Engineers Performance</h5>
                    <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
                      <table className="gaming-table">
                        <thead>
                          <tr>
                            <th>Engineer</th>
                            <th>Created</th>
                            <th>Resolved</th>
                            <th>Closed</th>
                            <th>Performance</th>
                          </tr>
                        </thead>
                        <tbody>
                          {allEngineersReports
                            .sort((a, b) => {
                              const aResolved = reportType === 'daily' ? a.tickets_resolved : a.total_tickets_resolved;
                              const bResolved = reportType === 'daily' ? b.tickets_resolved : b.total_tickets_resolved;
                              return bResolved - aResolved;
                            })
                            .map((report, index) => {
                              const resolved = reportType === 'daily' ? report.tickets_resolved : report.total_tickets_resolved;
                              const created = reportType === 'daily' ? report.tickets_created : report.total_tickets_created;
                              const performance = created > 0 ? Math.round((resolved / created) * 100) : 0;
                              return (
                                <tr key={index}>
                                  <td>
                                    <span style={{ marginRight: '8px' }}>
                                      {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`}
                                    </span>
                                    {report.engineer_name}
                                  </td>
                                  <td>{reportType === 'daily' ? report.tickets_created : report.total_tickets_created}</td>
                                  <td style={{ color: 'var(--accent-green)' }}>{resolved}</td>
                                  <td style={{ color: 'var(--accent-purple)' }}>{reportType === 'daily' ? report.tickets_closed : report.total_tickets_closed}</td>
                                  <td>
                                    <div className="d-flex align-items-center gap-2">
                                      <div className="gaming-progress" style={{ width: '60px', height: '6px' }}>
                                        <div className="gaming-progress-bar" style={{ width: `${performance}%` }}></div>
                                      </div>
                                      <span>{performance}%</span>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Single Engineer Daily Report */}
            {viewMode === 'single' && reportType === 'daily' && dailyReport && (
              <div className="row">
                <div className="col-12 mb-4">
                  <div className="gaming-card">
                    <h4 className="neon-text mb-3">
                      📅 Daily Report - {dailyReport.date}
                    </h4>
                    <p className="text-secondary">Engineer: <strong>{dailyReport.engineer_name}</strong></p>
                  </div>
                </div>

                {/* Summary Stats */}
                <div className="col-md-3 mb-3">
                  <div className="stat-card">
                    <div className="stat-value">{dailyReport.tickets_created}</div>
                    <div className="stat-label">🎫 Tickets Created</div>
                  </div>
                </div>
                <div className="col-md-3 mb-3">
                  <div className="stat-card">
                    <div className="stat-value" style={{ color: 'var(--accent-green)' }}>
                      {dailyReport.tickets_resolved}
                    </div>
                    <div className="stat-label">✅ Tickets Resolved</div>
                  </div>
                </div>
                <div className="col-md-3 mb-3">
                  <div className="stat-card">
                    <div className="stat-value" style={{ color: 'var(--accent-purple)' }}>
                      {dailyReport.tickets_closed}
                    </div>
                    <div className="stat-label">🔒 Tickets Closed</div>
                  </div>
                </div>
                <div className="col-md-3 mb-3">
                  <div className="stat-card">
                    <div className="stat-value" style={{ color: 'var(--accent-yellow)' }}>
                      {dailyReport.avg_resolution_time_hours || 0}
                    </div>
                    <div className="stat-label">⏱️ Avg Resolution (hrs)</div>
                  </div>
                </div>

                {/* Current Status */}
                <div className="col-12 mb-4">
                  <div className="gaming-card">
                    <h5 className="mb-3">📊 Current Ticket Status</h5>
                    <div className="row">
                      <div className="col-md-4">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <span>🆕 Open</span>
                          <span className="gaming-badge badge-medium">{dailyReport.tickets_open}</span>
                        </div>
                      </div>
                      <div className="col-md-4">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <span>🔄 In Progress</span>
                          <span className="gaming-badge badge-high">{dailyReport.tickets_in_progress}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bleached Tickets */}
                {dailyReport.tickets_bleached_since_days.length > 0 && (
                  <div className="col-12">
                    <div className="gaming-card" style={{ borderColor: 'var(--accent-red)' }}>
                      <h5 className="text-danger mb-3">⚠️ Tickets Bleached (Open for long time)</h5>
                      {dailyReport.tickets_bleached_since_days.map((item, index) => (
                        <div key={index} className="d-flex justify-content-between align-items-center mb-2">
                          <span>More than {item.days} days</span>
                          <span className="gaming-badge badge-critical">{item.count} tickets</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Single Engineer Monthly Report */}
            {viewMode === 'single' && reportType === 'monthly' && monthlyReport && (
              <div className="row">
                <div className="col-12 mb-4">
                  <div className="gaming-card">
                    <h4 className="neon-text mb-3">
                      📆 Monthly Report - {months[monthlyReport.month - 1]} {monthlyReport.year}
                    </h4>
                    <p className="text-secondary">Engineer: <strong>{monthlyReport.engineer_name}</strong></p>
                  </div>
                </div>

                {/* Summary Stats */}
                <div className="col-md-4 mb-3">
                  <div className="stat-card">
                    <div className="stat-value">{monthlyReport.total_tickets_created}</div>
                    <div className="stat-label">🎫 Total Created</div>
                  </div>
                </div>
                <div className="col-md-4 mb-3">
                  <div className="stat-card">
                    <div className="stat-value" style={{ color: 'var(--accent-green)' }}>
                      {monthlyReport.total_tickets_resolved}
                    </div>
                    <div className="stat-label">✅ Total Resolved</div>
                  </div>
                </div>
                <div className="col-md-4 mb-3">
                  <div className="stat-card">
                    <div className="stat-value" style={{ color: 'var(--accent-purple)' }}>
                      {monthlyReport.total_tickets_closed}
                    </div>
                    <div className="stat-label">🔒 Total Closed</div>
                  </div>
                </div>

                {/* Daily Breakdown */}
                <div className="col-12 mb-4">
                  <div className="gaming-card">
                    <h5 className="mb-3">📊 Daily Breakdown</h5>
                    <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                      <table className="gaming-table">
                        <thead>
                          <tr>
                            <th>Day</th>
                            <th>Created</th>
                            <th>Resolved</th>
                            <th>Closed</th>
                          </tr>
                        </thead>
                        <tbody>
                          {monthlyReport.daily_breakdown.map((day, index) => (
                            <tr key={index}>
                              <td>Day {day.day}</td>
                              <td>{day.tickets_created}</td>
                              <td style={{ color: 'var(--accent-green)' }}>{day.tickets_resolved}</td>
                              <td style={{ color: 'var(--accent-purple)' }}>{day.tickets_closed}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Bleached Summary */}
                {monthlyReport.tickets_bleached_summary.length > 0 && (
                  <div className="col-12">
                    <div className="gaming-card" style={{ borderColor: 'var(--accent-red)' }}>
                      <h5 className="text-danger mb-3">⚠️ Tickets Bleached Summary</h5>
                      {monthlyReport.tickets_bleached_summary.map((item, index) => (
                        <div key={index} className="d-flex justify-content-between align-items-center mb-2">
                          <span>More than {item.days} days old</span>
                          <span className="gaming-badge badge-critical">{item.count} tickets</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </motion.div>
    </div>
  );
};

export default Reports;

