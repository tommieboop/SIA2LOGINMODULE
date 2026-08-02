import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getMyViolations, getViolationTypes } from '../services/violations';
import logo from '../../../logo.png';

export default function StudentDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [violations, setViolations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [vData] = await Promise.all([getMyViolations()]);
        setViolations(vData.violations || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  const activeCount = violations.filter(v => v.status === 'active').length;
  const resolvedCount = violations.filter(v => v.status === 'resolved').length;
  const pendingCount = violations.filter(v => v.status === 'pending').length;
  const displayId = user?.student_id || user?.employee_id || user?.id || '-';

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <img src={logo} alt="Logo" />
          <div>
            <h2>GRC Violation</h2>
            <span>Monitoring System</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <Link to="/student-dashboard" className="active">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
            Dashboard
          </Link>
          <Link to="/report">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
            Report Violation
          </Link>
          <Link to="/student-records">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            My Records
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
          <h1>Student Dashboard</h1>
          <div className="user-badge">
            <span>{user?.username || 'Student'}</span>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon blue">!</div>
            <div className="stat-info">
              <h3>{activeCount}</h3>
              <p>Active Cases</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green">✓</div>
            <div className="stat-info">
              <h3>{resolvedCount}</h3>
              <p>Resolved Cases</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon yellow">◷</div>
            <div className="stat-info">
              <h3>{pendingCount}</h3>
              <p>Pending Alerts</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon red">#</div>
            <div className="stat-info">
              <h3>{violations.length}</h3>
              <p>Total Violations</p>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '24px', alignItems: 'start' }}>
          <div className="profile-card">
            <div className="profile-header">
              <div className="profile-avatar">GB</div>
              <div className="profile-info">
                <h2>GAB BALTAZAR</h2>
                <p>Student</p>
              </div>
            </div>
            <div className="profile-details">
              <div className="profile-detail">
                <span className="label">Course</span>
                <span className="value">BSIT-201</span>
              </div>
              <div className="profile-detail">
                <span className="label">Year</span>
                <span className="value">2nd Year</span>
              </div>
              <div className="profile-detail">
                <span className="label">Email</span>
                <span className="value">{user?.email || '-'}</span>
              </div>
              <div className="profile-detail">
                <span className="label">Student ID</span>
                <span className="value">{displayId}</span>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">Violation History</div>
                <div className="card-subtitle">Your recent violation records</div>
              </div>
            </div>
            {loading ? (
              <div className="empty-state">Loading...</div>
            ) : violations.length === 0 ? (
              <div className="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                <h3>No violations yet</h3>
                <p>You have a clean record. Keep it up!</p>
              </div>
            ) : (
              <div className="violation-list">
                {violations.map(v => (
                  <div key={v.id} className={`violation-item ${v.status}`}>
                    <div className={`violation-icon ${v.status}`}>
                      {v.status === 'resolved' ? '✓' : v.status === 'pending' ? '◷' : '!'}
                    </div>
                    <div className="violation-content">
                      <h4>{v.type?.name || 'Violation'}</h4>
                      <p>{v.description || 'No description provided.'}</p>
                      <div className="violation-meta">
                        <span>Case: {v.case_code || '-'}</span>
                        <span>Status: {v.status}</span>
                        <span>Due: {v.due_date ? new Date(v.due_date).toLocaleDateString() : '-'}</span>
                      </div>
                    </div>
                    <span className={`badge badge-${v.status}`}>{v.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card" style={{ marginTop: '24px' }}>
          <div className="card-header">
            <div>
              <div className="card-title">Violation Types & Penalties</div>
              <div className="card-subtitle">Articles VI Code of Discipline</div>
            </div>
          </div>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Violation</th>
                  <th>Category</th>
                  <th>Penalty Level</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Not Wearing Proper Uniform</td>
                  <td><span className="badge badge-minor">Minor</span></td>
                  <td>Penalty 1</td>
                  <td>Failure to wear prescribed school uniform</td>
                </tr>
                <tr>
                  <td>Vandalism</td>
                  <td><span className="badge badge-minor">Minor</span></td>
                  <td>Penalty 2</td>
                  <td>Destruction or defacement of school property</td>
                </tr>
                <tr>
                  <td>Bullying</td>
                  <td><span className="badge badge-major">Major</span></td>
                  <td>Penalty 3</td>
                  <td>Intimidation or harassment of others</td>
                </tr>
                <tr>
                  <td>Colored Hair</td>
                  <td><span className="badge badge-minor">Minor</span></td>
                  <td>Penalty 4</td>
                  <td>Non-compliance with hair color policy</td>
                </tr>
                <tr>
                  <td>Smoking</td>
                  <td><span className="badge badge-major">Major</span></td>
                  <td>Penalty 6</td>
                  <td>Smoking within school premises</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
