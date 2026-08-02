import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { logout as apiLogout } from '../services/api';
import logo from '../../../logo.png';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      await apiLogout();
    } catch {
      // ignore
    }
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-card">
        <div className="dashboard-header">
          <div className="login-logo">
            <img src={logo} alt="Logo" width="64" height="64" />
          </div>
          <h1>Dashboard</h1>
          <p className="login-subtitle">You are authenticated</p>
        </div>

        <div className="user-info">
          <div className="info-row">
            <span className="info-label">Username</span>
            <span className="info-value">{user?.username}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Email</span>
            <span className="info-value">{user?.email}</span>
          </div>
          <div className="info-row">
            <span className="info-label">User ID</span>
            <span className="info-value">{user?.id}</span>
          </div>
        </div>

        <button onClick={handleLogout} className="btn btn-primary neumorphic-btn">
          Sign Out
        </button>
      </div>
    </div>
  );
}
