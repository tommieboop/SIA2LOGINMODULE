import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getAllCases, updateViolation } from '../services/violations';

export default function AdminCases() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [cases, setCases] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCases();
    if (user?.role !== 'admin') {
      navigate('/student-dashboard', { replace: true });
    }
  }, []);

  async function loadCases() {
    setLoading(true);
    try {
      const data = await getAllCases();
      setCases(data.violations || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleResolve(id) {
    try {
      await updateViolation(id, { status: 'resolved' });
      setCases(cases.map(c => c.id === id ? { ...c, status: 'resolved' } : c));
    } catch (err) {
      alert(err.message || 'Failed to update case.');
    }
  }

  const filtered = filter === 'all' ? cases : cases.filter(c => c.status === filter);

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
          <Link to="/admin/students">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
            Track History
          </Link>
          <Link to="/admin/cases" className="active">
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
          <h1>Cases Management</h1>
        </div>

        <div className="tabs">
          <button className={`tab ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>All Cases</button>
          <button className={`tab ${filter === 'active' ? 'active' : ''}`} onClick={() => setFilter('active')}>Active</button>
          <button className={`tab ${filter === 'resolved' ? 'active' : ''}`} onClick={() => setFilter('resolved')}>Resolved</button>
          <button className={`tab ${filter === 'pending' ? 'active' : ''}`} onClick={() => setFilter('pending')}>Pending</button>
        </div>

        <div className="card">
          {loading ? (
            <div className="empty-state">Loading...</div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <h3>No cases found</h3>
              <p>No violations match the selected filter.</p>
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
                    <th>Due Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(c => (
                    <tr key={c.id}>
                      <td>{c.case_code || `#${c.id}`}</td>
                      <td>{c.type?.name || '-'}</td>
                      <td><span className={`badge badge-${c.minor_major}`}>{c.minor_major}</span></td>
                      <td><span className={`badge badge-${c.status}`}>{c.status}</span></td>
                      <td>{c.due_date ? new Date(c.due_date).toLocaleDateString() : '-'}</td>
                      <td>
                        {c.status !== 'resolved' && (
                          <button className="btn btn-success btn-sm" onClick={() => handleResolve(c.id)}>
                            Resolve
                          </button>
                        )}
                      </td>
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
