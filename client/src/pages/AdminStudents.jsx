import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getAdminStudents, getViolationHistory } from '../services/violations';
import { getViolationTypes } from '../services/violations';

export default function AdminStudents() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [filters, setFilters] = useState({ search: '', type: '', status: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStudents();
    if (user?.role !== 'admin') {
      navigate('/student-dashboard', { replace: true });
    }
  }, [filters]);

  async function loadStudents() {
    setLoading(true);
    try {
      const data = await getAdminStudents(filters);
      setStudents(data.students || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function handleFilterChange(e) {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  }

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
          <h1>Track Violation History</h1>
        </div>

        <div className="filters">
          <div className="search-box">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" name="search" placeholder="Search student..." value={filters.search} onChange={handleFilterChange} />
          </div>
          <div className="filter-group">
            <label>Course</label>
            <select name="course" className="form-control" value={filters.course} onChange={handleFilterChange}>
              <option value="">All Courses</option>
              <option value="bsit">BSIT</option>
              <option value="bscs">BSCS</option>
              <option value="bsba">BSBA</option>
            </select>
          </div>
          <div className="filter-group">
            <label>Section</label>
            <select name="section" className="form-control" value={filters.section} onChange={handleFilterChange}>
              <option value="">All Sections</option>
              <option value="a">A</option>
              <option value="b">B</option>
              <option value="c">C</option>
            </select>
          </div>
        </div>

        <div className="table-container">
          {loading ? (
            <div className="empty-state">Loading...</div>
          ) : students.length === 0 ? (
            <div className="empty-state">
              <h3>No students found</h3>
              <p>Try adjusting your filters.</p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Email</th>
                    <th>Violations</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map(s => (
                    <tr key={s.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div className="student-card-avatar" style={{ width: '36px', height: '36px', fontSize: '14px' }}>
                            {s.username?.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600 }}>{s.username}</div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>ID: {s.id}</div>
                          </div>
                        </div>
                      </td>
                      <td>{s.email}</td>
                      <td>{s.violations?.length || 0} records</td>
                      <td>
                        <button className="btn btn-primary btn-sm" onClick={() => navigate(`/admin/student/${s.id}`)}>
                          View Details
                        </button>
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
