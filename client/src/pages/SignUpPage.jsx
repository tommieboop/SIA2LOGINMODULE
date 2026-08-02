import { useRef, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../services/api';
import ReCaptchaWidget from '../components/ReCaptchaWidget';
import logo from '../../../logo.png';

const SECTION_MAP = {
  CCS: {
    '1st Year': ['101','102','103','104','105','106','107','108'],
    '2nd Year': ['201','202','203','204','205','206','207'],
    '3rd Year': ['301','302','303','304','305','306','307'],
    '4th Year': ['401','402','403','404','405','406','407'],
  },
  COA: {
    '1st Year': ['101','102','103'],
    '2nd Year': ['201','202','203'],
    '3rd Year': ['301','302','303'],
    '4th Year': ['401','402','403'],
  },
  CBAE: {
    FM: {
      '1st Year': ['101','102'],
      '2nd Year': ['201','202'],
      '3rd Year': ['301','302'],
    },
    EN: {
      '1st Year': ['101'],
      '2nd Year': ['201'],
      '3rd Year': ['301'],
      '4th Year': ['401'],
    },
    MM: {
      '1st Year': ['101','102','103'],
      '2nd Year': ['201','202','203','204'],
      '3rd Year': ['301','302','303'],
      '4th Year': ['401','402','403','404'],
    },
    HR: {
      '1st Year': ['101','102','103'],
      '2nd Year': ['201','202','203'],
      '3rd Year': ['301','302','303'],
      '4th Year': ['401','402','403'],
    },
  },
  COE: {
    EDUC: {
      '1st Year': ['101','102','103','104','105','106'],
    },
    ELEM: {
      '2nd Year': ['201','202'],
      '3rd Year': ['301','302'],
      '4th Year': ['401','402'],
    },
    FIL: {
      '2nd Year': ['201'],
      '3rd Year': ['301','302'],
    },
    ENG: {
      '2nd Year': ['201'],
      '3rd Year': ['301'],
      '4th Year': ['401','402'],
    },
    SOCSCI: {
      '2nd Year': ['201'],
    },
    SOC: {
      '3rd Year': ['301'],
    },
    VAL: {
      '2nd Year': ['201'],
      '3rd Year': ['301'],
    },
    TCP: ['TCP'],
  },
};

export default function SignUpPage() {
  const navigate = useNavigate();
  const [accountType, setAccountType] = useState('student');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [year, setYear] = useState('');
  const [course, setCourse] = useState('');
  const [track, setTrack] = useState('');
  const [section, setSection] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [rolePosition, setRolePosition] = useState('');
  const [department, setDepartment] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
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

  function getPasswordErrors(pwd) {
    const errors = [];
    if (pwd.length < 8) errors.push('at least 8 characters');
    if (!/[A-Z]/.test(pwd)) errors.push('an uppercase letter');
    if (!/[a-z]/.test(pwd)) errors.push('a lowercase letter');
    if (!/[0-9]/.test(pwd)) errors.push('a number');
    if (!/[!@#$%^&*()_+\-={}\[\]|:;"'<>,.?/~`]/.test(pwd)) errors.push('a special character');
    return errors;
  }

  const availableSections = useMemo(() => {
    if (!year || !course) return [];
    if (course === 'CCS' || course === 'COA') {
      return SECTION_MAP[course]?.[year] || [];
    }
    if (course === 'CBAE' || course === 'COE') {
      if (!track) return [];
      return SECTION_MAP[course]?.[track]?.[year] || [];
    }
    return [];
  }, [year, course, track]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!fullName.trim() || !email.trim() || !password.trim() || !confirmPassword.trim()) {
      setError('All required fields must be filled.');
      return;
    }

    if (accountType === 'student') {
      if (!studentId.trim() || !year.trim() || !course.trim() || !section.trim()) {
        setError('All student fields are required.');
        return;
      }
    } else {
      if (!employeeId.trim() || !rolePosition.trim() || !department.trim()) {
        setError('All admin fields are required.');
        return;
      }
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    const pwdErrors = getPasswordErrors(password);
    if (pwdErrors.length > 0) {
      setError(`Password must contain ${pwdErrors.join(', ')}.`);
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
      const payload = {
        username: fullName.trim(),
        email: email.trim(),
        password,
        role: accountType,
        full_name: fullName.trim(),
        ...(accountType === 'student'
          ? { student_id: studentId.trim(), year: year.trim(), course: course.trim(), section: section.trim() }
          : { employee_id: employeeId.trim(), role_position: rolePosition.trim(), department: department.trim() }),
        recaptchaToken: captchaToken,
      };
      const data = await register(payload);
      setMessage(data.message);
      clearCaptcha();
      setTimeout(() => navigate('/login'), 2000);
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
          <h1>Create Account</h1>
          <p className="login-subtitle">Register for SIA2 Login Module</p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {error && <div className="alert alert-error">{error}</div>}
          {message && <div className="alert alert-success">{message}</div>}

          <div className="form-group">
            <label>I am a:</label>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                type="button"
                className={`btn ${accountType === 'student' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => { setAccountType('student'); setTrack(''); setSection(''); }}
                style={{ flex: 1 }}
              >
                Student
              </button>
              <button
                type="button"
                className={`btn ${accountType === 'admin' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setAccountType('admin')}
                style={{ flex: 1 }}
              >
                Admin
              </button>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="fullName">Full Name</label>
            <input
              id="fullName"
              type="text"
              className="neumorphic-input"
              placeholder="Enter your full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoComplete="name"
              autoFocus
            />
          </div>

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
            />
          </div>

          {accountType === 'student' ? (
            <>
              <div className="form-group">
                <label htmlFor="studentId">Student ID</label>
                <input
                  id="studentId"
                  type="text"
                  className="neumorphic-input"
                  placeholder="Enter your student ID"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="year">Year</label>
                <select id="year" className="neumorphic-input" value={year} onChange={(e) => { setYear(e.target.value); setSection(''); }}>
                  <option value="">Select year</option>
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="course">Course</label>
                <select id="course" className="neumorphic-input" value={course} onChange={(e) => { setCourse(e.target.value); setTrack(''); setSection(''); }}>
                  <option value="">Select course</option>
                  <option value="CCS">CCS</option>
                  <option value="CBAE">CBAE</option>
                  <option value="COA">COA</option>
                  <option value="COE">COE</option>
                </select>
              </div>

              {(course === 'CBAE' || course === 'COE') && (
                <div className="form-group">
                  <label htmlFor="track">Track/Department</label>
                  <select id="track" className="neumorphic-input" value={track} onChange={(e) => { setTrack(e.target.value); setSection(''); }}>
                    <option value="">Select track/department</option>
                    {course === 'CBAE' ? (
                      <>
                        <option value="FM">FM</option>
                        <option value="EN">EN</option>
                        <option value="MM">MM</option>
                        <option value="HR">HR</option>
                      </>
                    ) : (
                      <>
                        <option value="EDUC">EDUC</option>
                        <option value="ELEM">ELEM</option>
                        <option value="FIL">FIL</option>
                        <option value="ENG">ENG</option>
                        <option value="SOCSCI">SOCSCI</option>
                        <option value="SOC">SOC</option>
                        <option value="VAL">VAL</option>
                        <option value="TCP">TCP</option>
                      </>
                    )}
                  </select>
                </div>
              )}

              {(course && year) && (
                <div className="form-group">
                  <label htmlFor="section">Section</label>
                  <select id="section" className="neumorphic-input" value={section} onChange={(e) => setSection(e.target.value)}>
                    <option value="">Select section</option>
                    {availableSections.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="form-group">
                <label htmlFor="employeeId">Employee ID</label>
                <input
                  id="employeeId"
                  type="text"
                  className="neumorphic-input"
                  placeholder="Enter your employee ID"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="rolePosition">Role/Position</label>
                <input
                  id="rolePosition"
                  type="text"
                  className="neumorphic-input"
                  placeholder="e.g. Professor, Admin Officer"
                  value={rolePosition}
                  onChange={(e) => setRolePosition(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="department">Department</label>
                <input
                  id="department"
                  type="text"
                  className="neumorphic-input"
                  placeholder="e.g. IT, HR, Academics"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="password-wrapper">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className="neumorphic-input"
                placeholder="Min. 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34-3-3-3z"/></svg>
                ) : (
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/></svg>
                )}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <div className="password-wrapper">
              <input
                id="confirmPassword"
                type={showConfirm ? 'text' : 'password'}
                className="neumorphic-input"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirm(!showConfirm)}
                tabIndex={-1}
                aria-label={showConfirm ? 'Hide password' : 'Show password'}
              >
                {showConfirm ? (
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34-3-3-3z"/></svg>
                ) : (
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/></svg>
                )}
              </button>
            </div>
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
            {submitting ? 'Creating account...' : 'Sign Up'}
          </button>

          <div className="form-footer">
            Already have an account? <Link to="/login">Log In</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
