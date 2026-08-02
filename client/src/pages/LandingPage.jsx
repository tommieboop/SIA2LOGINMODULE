import { Link } from 'react-router-dom';
import logo from '../../../logo.png';

export default function LandingPage() {
  return (
    <div className="login-page">
      <div className="login-card" style={{ textAlign: 'center', maxWidth: '400px' }}>
        <div className="login-header">
          <div className="login-logo">
            <img src={logo} alt="Logo" width="64" height="64" />
          </div>
          <h1>SIA2 Login Module</h1>
          <p className="login-subtitle">System Integration &amp; Architecture</p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '24px' }}>
          <Link to="/login?role=admin" className="btn btn-primary neumorphic-btn" style={{ textDecoration: 'none' }}>
            Login as Admin
          </Link>
          <Link to="/login?role=student" className="btn btn-primary neumorphic-btn" style={{ textDecoration: 'none' }}>
            Login as Student
          </Link>
          <Link to="/sign-up" className="btn btn-secondary" style={{ textDecoration: 'none', background: '#ffffff', color: '#CB0E0E', border: '1px solid rgba(203,14,14,0.3)' }}>
            No account? Register
          </Link>
        </div>
      </div>
    </div>
  );
}
