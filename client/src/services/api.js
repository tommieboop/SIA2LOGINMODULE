const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/auth';

function getHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function request(method, path, body) {
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: getHeaders(),
      credentials: 'include',
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    const err = new Error('Unable to reach the server. Please make sure the backend is running.');
    err.cause = error;
    throw err;
  }

  if (res.status === 204) {
    return {};
  }

  let data = null;
  const contentType = res.headers.get('content-type');
  
  // Only parse JSON if response has content
  if (contentType && contentType.includes('application/json') && res.status !== 204) {
    try {
      data = await res.json();
    } catch (e) {
      // If JSON parsing fails, continue with null data
      console.error('Failed to parse JSON response:', e);
    }
  }

  if (!res.ok) {
    const message = data?.message || `Request failed with status ${res.status}`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data || {};
}

export function login(username, password, rememberMe, mfaCode, recaptchaToken) {
  return request('POST', '/login', { username, password, rememberMe, mfaCode, recaptchaToken });
}

export function logout() {
  return request('POST', '/logout');
}

export function getMe() {
  return request('GET', '/me');
}

export function requestPasswordChange(email, recaptchaToken) {
  return request('POST', '/change-password', { email, recaptchaToken });
}

export function setNewPassword(token, email, password) {
  return request('POST', '/set-new-password', { token, email, password });
}

export function register(payload) {
  return request('POST', '/register', payload);
}

export function setupMfa() {
  return request('POST', '/mfa/setup');
}
