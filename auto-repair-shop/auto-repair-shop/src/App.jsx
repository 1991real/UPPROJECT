import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Orders from './pages/Orders';
import Clients from './pages/Clients';
import Cars from './pages/Cars';
import Employees from './pages/Employees';
import SpareParts from './pages/SpareParts';
import Works from './pages/Works';
import Schedules from './pages/Schedules';
import Reports from './pages/Reports';
import Layout from './components/Layout';
import { authAPI } from './services/api';
import './styles/App.css';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const auth = authAPI.getAuth();
    if (auth.username && auth.password) {
      setIsAuthenticated(true);
      // You might want to validate the stored credentials here
    }
  }, []);

  const handleLogin = (userData) => {
    setIsAuthenticated(true);
    setUser(userData);
  };

  const handleLogout = () => {
    authAPI.logout();
    setIsAuthenticated(false);
    setUser(null);
  };

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Router>
      <Layout user={user} onLogout={handleLogout}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/clients" element={<Clients />} />
          <Route path="/cars" element={<Cars />} />
          <Route path="/employees" element={<Employees />} />
          <Route path="/spare-parts" element={<SpareParts />} />
          <Route path="/works" element={<Works />} />
          <Route path="/schedules" element={<Schedules />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
