import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getViolationTypes, createViolation } from '../services/violations';

export default function AdminRecordViolation() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [types, setTypes] = useState([]);
  const [form, setForm] = useState({
    violation_type_id: '',
    description: '',
    location: '',
    reported_by: user?.username || '',
    date_time: new Date().toISOString().slice(0, 16),
    due_date: '',
    sanction: '',
    minor_major: 'minor',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    getViolationTypes().then(d => setTypes(d.types || [])).catch(console.error);
    if (user?.role !== 'admin') {
      navigate('/student-dashboard', { replace: true });
    }
  }, []);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!form.violation_type_id) {
      setError('Please select a violation type.');
      return;
    }
    setSubmitting(true);
    try {
      await createViolation(form);
      setSuccess('Violation recorded successfully.');
      setForm({
        violation_type_id: '',
        description: '',
        location: '',
        reported_by: user?.username || '',
        date_time: new Date().toISOString().slice(0, 16),
        due_date: '',
        sanction: '',
        minor_major: 'minor',
      });
    } catch (err) {
      setError(err.message || 'Failed to record violation.');
    } finally {
      setSubmitting(false);
    }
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
          <Link to="/admin/record" className="active">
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
          <button onClick={() => navigate('/')}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            Log Out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <div className="top-bar">
          <h1>Record Violation</h1>
        </div>

        <div className="card" style={{ maxWidth: '700px' }}>
          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Violator (Student ID / Username)</label>
              <input type="text" className="form-control" placeholder="Enter student username or ID" disabled value="(logged-in admin)" />
            </div>
            <div className="form-group">
              <label>Violation Type</label>
              <select name="violation_type_id" className="form-control" value={form.violation_type_id} onChange={handleChange}>
                <option value="">Select violation type</option>
                {types.map(t => (
                  <option key={t.id} value={t.id}>{t.name} ({t.category})</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Date and Time</label>
              <input type="datetime-local" name="date_time" className="form-control" value={form.date_time} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Location</label>
              <input type="text" name="location" className="form-control" placeholder="Where did it happen?" value={form.location} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea name="description" className="form-control" placeholder="Describe the circumstances..." value={form.description} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Reported By</label>
              <input type="text" name="reported_by" className="form-control" value={form.reported_by} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Category</label>
              <select name="minor_major" className="form-control" value={form.minor_major} onChange={handleChange}>
                <option value="minor">Minor Offense</option>
                <option value="major">Major Offense</option>
              </select>
            </div>
            <div className="form-group">
              <label>Due Date</label>
              <input type="date" name="due_date" className="form-control" value={form.due_date} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Sanction</label>
              <textarea name="sanction" className="form-control" placeholder="Recommended sanction..." value={form.sanction} onChange={handleChange} />
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/admin')}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Recording...' : 'Send Notification'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
