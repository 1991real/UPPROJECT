import { useState, useEffect } from 'react';
import { ordersAPI, clientsAPI, carsAPI, employeesAPI } from '../services/api';
import '../styles/Dashboard.css';

function Dashboard() {
  const [stats, setStats] = useState({
    totalOrders: 0,
    activeOrders: 0,
    totalClients: 0,
    totalCars: 0,
    totalEmployees: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [orders, clients, cars, employees] = await Promise.all([
        ordersAPI.getAll(),
        clientsAPI.getAll(),
        carsAPI.getAll(),
        employeesAPI.getAll(),
      ]);

      setStats({
        totalOrders: orders.length,
        activeOrders: orders.filter(o => o.StatusID !== 3).length,
        totalClients: clients.length,
        totalCars: cars.length,
        totalEmployees: employees.length,
      });
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  return (
    <div className="dashboard">
      <h1>Dashboard</h1>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">📋</div>
          <div className="stat-info">
            <h3>Total Orders</h3>
            <p className="stat-value">{stats.totalOrders}</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🔧</div>
          <div className="stat-info">
            <h3>Active Orders</h3>
            <p className="stat-value">{stats.activeOrders}</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-info">
            <h3>Clients</h3>
            <p className="stat-value">{stats.totalClients}</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🚗</div>
          <div className="stat-info">
            <h3>Cars</h3>
            <p className="stat-value">{stats.totalCars}</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">👷</div>
          <div className="stat-info">
            <h3>Employees</h3>
            <p className="stat-value">{stats.totalEmployees}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
