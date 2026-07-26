const API_BASE = import.meta.env.VITE_API_URL || '/api';

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function getStoredToken() {
  return localStorage.getItem('mq_token') || sessionStorage.getItem('mq_token');
}

export function setStoredToken(token, persist = false) {
  localStorage.removeItem('mq_token');
  sessionStorage.removeItem('mq_token');
  if (token) {
    (persist ? localStorage : sessionStorage).setItem('mq_token', token);
  }
}

export function clearStoredToken() {
  localStorage.removeItem('mq_token');
  sessionStorage.removeItem('mq_token');
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(data.error || 'Request failed', response.status);
  }

  return data;
}

export const api = {
  register: (body) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),

  login: (body) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),

  me: () => request('/auth/me'),

  joinQueue: (body) =>
    request('/queue/join', { method: 'POST', body: JSON.stringify(body) }),

  myQueueStatus: () => request('/queue/my-status'),

  myHistory: () => request('/queue/history'),

  providerQueue: () => request('/queue'),

  providerAllEntries: () => request('/queue/all'),

  providerEntryByToken: (token) => request(`/queue/token/${token}`),

  updateQueueStatus: (id, status, prescription, followUp) =>
    request(`/queue/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, prescription, followUp }),
    }),
};

export { ApiError, getStoredToken };
