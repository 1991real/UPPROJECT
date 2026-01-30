import { Link, useLocation } from 'react-router-dom';
import '../styles/Layout.css';

function Layout({ children, user, onLogout }) {
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>🚗 Auto Repair</h2>
          {user && <p className="user-info">{user.FullName}</p>}
        </div>
        <nav className="sidebar-nav">
          <Link to="/" className={isActive('/') ? 'active' : ''}>
            Dashboard
          </Link>
          <Link to="/orders" className={isActive('/orders') ? 'active' : ''}>
            Orders
          </Link>
          <Link to="/clients" className={isActive('/clients') ? 'active' : ''}>
            Clients
          </Link>
          <Link to="/cars" className={isActive('/cars') ? 'active' : ''}>
            Cars
          </Link>
          <Link to="/employees" className={isActive('/employees') ? 'active' : ''}>
            Employees
          </Link>
          <Link to="/spare-parts" className={isActive('/spare-parts') ? 'active' : ''}>
            Spare Parts
          </Link>
          <Link to="/works" className={isActive('/works') ? 'active' : ''}>
            Works
          </Link>
          <Link to="/schedules" className={isActive('/schedules') ? 'active' : ''}>
            Schedules
          </Link>
          <Link to="/reports" className={isActive('/reports') ? 'active' : ''}>
            Reports
          </Link>
        </nav>
        <button className="logout-btn" onClick={onLogout}>
          Logout
        </button>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}

export default Layout;
