import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { requestPasswordChange } from '../services/api';
import ReCaptchaWidget from '../components/ReCaptchaWidget';
import logo from '../../../logo.png';

export default function ChangePassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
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

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    if (!captchaToken) {
      setError('Please complete the reCAPTCHA challenge.');
      setCaptchaError('Please complete the reCAPTCHA challenge.');
      return;
    }

    setError('');
    setCaptchaError('');
    setSubmitting(true);
    try {
      const data = await requestPasswordChange(email, captchaToken);
      setMessage(data.message);
      clearCaptcha();
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
      clearCaptcha();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">
            <img src={logo} alt="Logo" width="64" height="64" />
          </div>
          <h1>Change Password</h1>
          <p className="login-subtitle">Enter your email to receive a password change link</p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {error && <div className="alert alert-error">{error}</div>}
          {message && <div className="alert alert-success">{message}</div>}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              className="neumorphic-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              autoFocus
            />
          </div>

          <div className="form-note">
            If you enter a registered email, a password change email will be sent to it.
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
            {submitting ? 'Sending...' : 'Send Change Link'}
          </button>

          <div className="form-footer">
            <Link to="/login">Back to Sign In</Link>
          </div>
        </form>
      </div>
    </div>
  );
}