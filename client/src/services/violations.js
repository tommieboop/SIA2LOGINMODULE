const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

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

  if (contentType && contentType.includes('application/json') && res.status !== 204) {
    try {
      data = await res.json();
    } catch (e) {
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

export function getViolationTypes() {
  return request('GET', '/violations/types');
}

export function getMyViolations() {
  return request('GET', '/violations/my');
}

export function getViolation(id) {
  return request('GET', `/violations/${id}`);
}

export function createViolation(payload) {
  return request('POST', '/violations', payload);
}

export function updateViolation(id, payload) {
  return request('PUT', `/violations/${id}`, payload);
}

export function deleteViolation(id) {
  return request('DELETE', `/violations/${id}`);
}

export function getAdminDashboard() {
  return request('GET', '/admin/dashboard');
}

export function getAdminStudents(query) {
  const qs = new URLSearchParams();
  if (query?.search) qs.set('search', query.search);
  if (query?.type) qs.set('type', query.type);
  if (query?.status) qs.set('status', query.status);
  if (query?.from) qs.set('from', query.from);
  if (query?.to) qs.set('to', query.to);
  const q = qs.toString();
  return request('GET', `/admin/students${q ? `?${q}` : ''}`);
}

export function getViolationHistory(userId) {
  return request('GET', `/admin/violation-history/${userId}`);
}

export function getAllCases() {
  return request('GET', '/violations/cases');
}

export function getPendingViolations() {
  return request('GET', '/violations/pending');
}
