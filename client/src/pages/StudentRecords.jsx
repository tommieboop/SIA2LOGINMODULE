import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getMyViolations } from '../services/violations';
import logo from '../../../logo.png';

export default function StudentRecords() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [violations, setViolations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await getMyViolations();
        setViolations(data.violations || []);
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
    navigate('/login', { replace: true });
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="login-logo">
            <img src={logo} alt="Logo" width="40" height="40" />
          </div>
          <div>
            <h2>GRC Violation</h2>
            <span>Monitoring System</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <Link to="/student-dashboard">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
            Dashboard
          </Link>
          <Link to="/report">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
            Report Violation
          </Link>
          <Link to="/student-records" className="active">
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
          <h1>My Records</h1>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Violation History</div>
              <div className="card-subtitle">All your recorded violations</div>
            </div>
          </div>
          {loading ? (
            <div className="empty-state">Loading...</div>
          ) : violations.length === 0 ? (
            <div className="empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              <h3>No violations yet</h3>
              <p>You have a clean record.</p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Case Code</th>
                    <th>Violation</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Due Date</th>
                  </tr>
                </thead>
                <tbody>
                  {violations.map(v => (
                    <tr key={v.id}>
                      <td>{v.case_code || `#${v.id}`}</td>
                      <td>{v.type?.name || '-'}</td>
                      <td><span className={`badge badge-${v.minor_major}`}>{v.minor_major}</span></td>
                      <td><span className={`badge badge-${v.status}`}>{v.status}</span></td>
                      <td>{v.date_time ? new Date(v.date_time).toLocaleDateString() : '-'}</td>
                      <td>{v.due_date ? new Date(v.due_date).toLocaleDateString() : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
