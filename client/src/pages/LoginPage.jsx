import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { login as apiLogin } from '../services/api';
import ReCaptchaWidget from '../components/ReCaptchaWidget';
import logo from '../../../logo.png';

export default function LoginPage() {
  const { loginSuccess, sessionExpired, dismissExpired } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaUserId, setMfaUserId] = useState(null);
  const [mfaCode, setMfaCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaError, setCaptchaError] = useState('');
  const captchaRef = useRef(null);

  function clearCaptcha() {
    setCaptchaToken('');
    setCaptchaError('');
    captchaRef.current?.reset();
  }

  function validate() {
    if (!identifier.trim() || !password.trim()) {
      setError('Invalid username or password.');
      return false;
    }
    return true;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!validate()) return;

    if (!captchaToken) {
      setError('Please complete the reCAPTCHA challenge.');
      setCaptchaError('Please complete the reCAPTCHA challenge.');
      return;
    }

    setError('');
    setCaptchaError('');
    setSubmitting(true);
    try {
      const data = await apiLogin(identifier, password, rememberMe, mfaRequired ? mfaCode : undefined, captchaToken);

      if (data.mfaRequired) {
        setMfaRequired(true);
        setMfaUserId(data.userId);
        setSubmitting(false);
        return;
      }

      loginSuccess(data.token, data.expiresAt, data.user);
      clearCaptcha();
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid username or password.');
      clearCaptcha();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      {sessionExpired && (
        <div className="session-expired-banner" onClick={dismissExpired}>
          Session expired. Please log in again.
        </div>
      )}

      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">
            <img src={logo} alt="Logo" width="64" height="64" />
          </div>
          <h1>SIA2 Login Module</h1>
          <p className="login-subtitle">System Integration &amp; Architecture</p>
        </div>

        {!mfaRequired ? (
          <form onSubmit={handleSubmit} noValidate>
            {error && <div className="alert alert-error">{error}</div>}

            <div className="form-group">
              <label htmlFor="identifier">Username or Email</label>
              <input
                id="identifier"
                type="text"
                className="neumorphic-input"
                placeholder="Enter your username or email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="username"
                autoFocus
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className="password-wrapper">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="neumorphic-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>
                  ) : (
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/></svg>
                  )}
                </button>
              </div>
            </div>

            <div className="form-row">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me</span>
              </label>
              <Link to="/change-password" className="forgot-link">Change password?</Link>
            </div>

            <ReCaptchaWidget
              ref={captchaRef}
              onChange={(token) => {
                setCaptchaToken(token || '');
                if (token) setCaptchaError('');
              }}
              onExpired={() => {
                setCaptchaToken('');
                setCaptchaError('reCAPTCHA expired. Please verify again.');
              }}
            />
            {captchaError && <div className="alert alert-error">{captchaError}</div>}

            <button
              type="submit"
              className="btn btn-primary neumorphic-btn"
              disabled={submitting}
            >
              {submitting ? 'Logging in...' : 'Log In'}
            </button>

            <div className="form-footer">
              Don't have an account? <Link to="/sign-up">Sign Up</Link>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <p className="mfa-instruction">
              Two-factor authentication is enabled for this account.<br />
              Enter the code from your authenticator app.
            </p>

            {error && <div className="alert alert-error">{error}</div>}

            <div className="form-group">
              <label htmlFor="mfaCode">Authentication Code</label>
              <input
                id="mfaCode"
                type="text"
                className="neumorphic-input"
                placeholder="000000"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                autoComplete="one-time-code"
                autoFocus
                maxLength={6}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary neumorphic-btn"
              disabled={submitting || mfaCode.length < 6}
            >
              {submitting ? 'Verifying...' : 'Verify & Sign In'}
            </button>

            <button
              type="button"
              className="btn btn-link"
              onClick={() => { setMfaRequired(false); setMfaCode(''); setError(''); }}
            >
              Back to login
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
