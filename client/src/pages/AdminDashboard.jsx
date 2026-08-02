import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getAdminDashboard, getAllCases, getPendingViolations } from '../services/violations';
import logo from '../../../logo.png';

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ totalViolations: 0, activeCases: 0, resolvedCases: 0, pendingAlerts: 0 });
  const [recentCases, setRecentCases] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [statsData, casesData] = await Promise.all([getAdminDashboard(), getAllCases()]);
        setStats(statsData);
        setRecentCases((casesData.violations || []).slice(0, 5));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    if (user?.role !== 'admin') {
      navigate('/student-dashboard', { replace: true });
      return;
    }
    load();
  }, []);

  async function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <img src={logo} alt="Logo" />
          <div>
            <h2>GRC Violation</h2>
            <span>Admin Panel</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <Link to="/admin" className="active">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
            Dashboard
          </Link>
          <Link to="/admin/record">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
            Record Violation
          </Link>
          <Link to="/admin/students">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
            Track History
          </Link>
          <Link to="/admin/cases">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            Apply Consequences
          </Link>
          <Link to="/admin/resolved">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>
            Resolve Cases
          </Link>
        </nav>
        <div className="sidebar-footer">
          <button onClick={handleLogout}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            Log Out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <div className="top-bar">
          <h1>Admin Dashboard</h1>
          <div className="user-badge">
            <span>{user?.username || 'Admin'}</span>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">Loading...</div>
        ) : (
          <>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon blue">#</div>
                <div className="stat-info">
                  <h3>{stats.totalViolations}</h3>
                  <p>Total Violations</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon yellow">◷</div>
                <div className="stat-info">
                  <h3>{stats.activeCases}</h3>
                  <p>Active Cases</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon green">✓</div>
                <div className="stat-info">
                  <h3>{stats.resolvedCases}</h3>
                  <p>Resolved Cases</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon red">!</div>
                <div className="stat-info">
                  <h3>{stats.pendingAlerts}</h3>
                  <p>Pending Alerts</p>
                </div>
              </div>
            </div>

            <div className="action-grid">
              <Link to="/admin/record" className="action-card">
                <div className="action-icon">+</div>
                <h3>Record Violation</h3>
                <p>Create a new violation record</p>
              </Link>
              <Link to="/admin/students" className="action-card">
                <div className="action-icon">⌕</div>
                <h3>Track History</h3>
                <p>View student violation history</p>
              </Link>
              <Link to="/admin/cases" className="action-card">
                <div className="action-icon">⚖</div>
                <h3>Apply Consequences</h3>
                <p>Manage sanctions and penalties</p>
              </Link>
              <Link to="/admin/resolved" className="action-card">
                <div className="action-icon">✓</div>
                <h3>Resolve Cases</h3>
                <p>Mark cases as resolved</p>
              </Link>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Recent Cases</div>
                  <div className="card-subtitle">Latest violation records</div>
                </div>
              </div>
              {recentCases.length === 0 ? (
                <div className="empty-state">
                  <h3>No cases yet</h3>
                  <p>Violations will appear here once recorded.</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Case Code</th>
                        <th>Violation</th>
                        <th>Status</th>
                        <th>Due Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentCases.map(c => (
                        <tr key={c.id}>
                          <td>{c.case_code || `#${c.id}`}</td>
                          <td>{c.type?.name || '-'}</td>
                          <td><span className={`badge badge-${c.status}`}>{c.status}</span></td>
                          <td>{c.due_date ? new Date(c.due_date).toLocaleDateString() : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
