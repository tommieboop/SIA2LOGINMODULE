import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getViolationTypes, createViolation } from '../services/violations';
import logo from '../../../logo.png';

export default function ReportViolation() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [types, setTypes] = useState([]);
  const [form, setForm] = useState({
    violation_type_id: '',
    description: '',
    location: '',
    date_time: new Date().toISOString().slice(0, 16),
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    getViolationTypes().then(d => setTypes(d.types || [])).catch(console.error);
    if (user?.role === 'admin') {
      navigate('/admin', { replace: true });
    }
  }, [user?.role, navigate]);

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
      await createViolation({
        ...form,
        reported_by: user?.username || 'self',
        minor_major: 'minor',
        status: 'pending',
      });
      setSuccess('Violation reported successfully. Pending admin review.');
      setForm({
        violation_type_id: '',
        description: '',
        location: '',
        date_time: new Date().toISOString().slice(0, 16),
      });
    } catch (err) {
      setError(err.message || 'Failed to report violation.');
    } finally {
      setSubmitting(false);
    }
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
          <Link to="/report" className="active">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
            Report Violation
          </Link>
          <Link to="/student-records">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            My Records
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
          <h1>Report Violation</h1>
        </div>

        <div className="card" style={{ maxWidth: '700px' }}>
          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}
          <form onSubmit={handleSubmit}>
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
              <label>Describe the circumstances</label>
              <textarea name="description" className="form-control" placeholder="Describe what happened..." value={form.description} onChange={handleChange} />
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/student-dashboard')}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
