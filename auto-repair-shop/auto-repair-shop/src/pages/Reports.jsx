import { useState } from 'react';
import { reportsAPI } from '../services/api';
import '../styles/Reports.css';

function Reports() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGenerateReport = async () => {
    setLoading(true);
    setError('');

    try {
      await reportsAPI.getFinancialReport();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="reports-container">
      <h1>Financial Reports</h1>
      
      <div className="report-card">
        <h2>📊 Financial Report</h2>
        <p>Generate a comprehensive financial report including:</p>
        <ul>
          <li>Total income from orders</li>
          <li>Total expenses from spare parts</li>
          <li>Profit calculation</li>
          <li>Most popular service</li>
        </ul>
        
        {error && <div className="error">{error}</div>}
        
        <button
          className="btn btn-primary"
          onClick={handleGenerateReport}
          disabled={loading}
        >
          {loading ? 'Generating...' : 'Generate PDF Report'}
        </button>
      </div>
    </div>
  );
}

export default Reports;
