import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getViolationHistory } from '../services/violations';

export default function AdminStudentDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [violations, setViolations] = useState([]);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await getViolationHistory(id);
        setViolations(data.violations || []);
        if (data.violations?.length > 0) {
          setStudent(data.violations[0].user || { username: `Student ${id}` });
        }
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
  }, [id]);

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <span style={{ fontSize: '24px' }}>⚖</span>
          <div>
            <h2>GRC Violation</h2>
            <span>Admin Panel</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <Link to="/admin">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
            Dashboard
          </Link>
          <Link to="/admin/record">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
            Record Violation
          </Link>
          <Link to="/admin/students" className="active">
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
          <button onClick={() => navigate('/')}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            Log Out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <div className="top-bar">
          <h1>Student Violation History</h1>
        </div>

        <div className="profile-card">
          <div className="profile-header">
            <div className="profile-avatar">{student?.username?.charAt(0).toUpperCase() || '?'}</div>
            <div className="profile-info">
              <h2>{student?.username || `Student ${id}`}</h2>
              <p>Violation Records</p>
            </div>
          </div>
          <div className="profile-details">
            <div className="profile-detail">
              <span className="label">Total Violations</span>
              <span className="value">{violations.length}</span>
            </div>
            <div className="profile-detail">
              <span className="label">Active</span>
              <span className="value">{violations.filter(v => v.status === 'active').length}</span>
            </div>
            <div className="profile-detail">
              <span className="label">Resolved</span>
              <span className="value">{violations.filter(v => v.status === 'resolved').length}</span>
            </div>
            <div className="profile-detail">
              <span className="label">Pending</span>
              <span className="value">{violations.filter(v => v.status === 'pending').length}</span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Violation History</div>
              <div className="card-subtitle">All recorded violations for this student</div>
            </div>
          </div>
          {loading ? (
            <div className="empty-state">Loading...</div>
          ) : violations.length === 0 ? (
            <div className="empty-state">
              <h3>No violations found</h3>
              <p>This student has a clean record.</p>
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
