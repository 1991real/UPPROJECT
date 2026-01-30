import { useState, useEffect } from 'react';
import { schedulesAPI, employeesAPI } from '../services/api';
import '../styles/DataTable.css';

function Schedules() {
  const [schedules, setSchedules] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [schedulesData, employeesData] = await Promise.all([
        schedulesAPI.getAll(),
        employeesAPI.getAll(),
      ]);
      setSchedules(schedulesData);
      setEmployees(employeesData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getEmployeeName = (employeeId) => {
    const employee = employees.find(e => e.EmployeeID === employeeId);
    return employee ? employee.FullName : 'Unknown';
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="data-table-container">
      <div className="header">
        <h1>Employee Schedules</h1>
      </div>

      {error && <div className="error">{error}</div>}

      <table className="data-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Employee</th>
            <th>Work Date</th>
            <th>Start Time</th>
            <th>End Time</th>
            <th>Status ID</th>
          </tr>
        </thead>
        <tbody>
          {schedules.map((schedule) => (
            <tr key={schedule.ScheduleID}>
              <td>{schedule.ScheduleID}</td>
              <td>{getEmployeeName(schedule.EmployeeID)}</td>
              <td>{new Date(schedule.WorkDate).toLocaleDateString()}</td>
              <td>{schedule.TimeStart || 'N/A'}</td>
              <td>{schedule.TimeEnd || 'N/A'}</td>
              <td>{schedule.StatusID}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Schedules;
