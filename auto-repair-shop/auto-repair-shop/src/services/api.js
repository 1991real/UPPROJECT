const API_BASE_URL = '/api';

// Authentication helpers
const getAuth = () => {
  const username = localStorage.getItem('username');
  const password = localStorage.getItem('password');
  return { username, password };
};

const isAuthenticated = () => {
  const { username, password } = getAuth();
  return !!(username && password);
};

const setAuth = (username, password) => {
  localStorage.setItem('username', username);
  localStorage.setItem('password', password);
};

const clearAuth = () => {
  localStorage.removeItem('username');
  localStorage.removeItem('password');
};

// Generic fetch helper
const apiFetch = async (url, options = {}) => {
  const { username, password } = getAuth();
  const { method = 'GET', body, headers = {} } = options;

  const config = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  };

  // Add auth to body for all requests
  if (method === 'GET') {
    const params = new URLSearchParams({ username, password });
    url += `?${params}`;
  } else {
    config.body = JSON.stringify({
      username,
      password,
      ...body,
    });
  }

  const response = await fetch(`${API_BASE_URL}${url}`, config);
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Network error' }));
    throw new Error(error.error || 'Request failed');
  }

  return response.json();
};

// Auth API
export const authAPI = {
  login: async (username, password) => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Login failed');
    }

    const data = await response.json();
    setAuth(username, password);
    return data;
  },

  register: async (userData) => {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Registration failed');
    }

    return response.json();
  },

  logout: () => {
    clearAuth();
  },

  isAuthenticated,
  getAuth,
};

// Orders API
export const ordersAPI = {
  getAll: () => apiFetch('/orders'),
  getById: (id) => apiFetch(`/orders/${id}`),
  create: (data) => apiFetch('/orders', { method: 'POST', body: data }),
  update: (id, data) => apiFetch(`/orders/${id}`, { method: 'PUT', body: data }),
  delete: (id) => apiFetch(`/orders/${id}`, { method: 'DELETE' }),
  complete: (id) => apiFetch(`/orders/complete/${id}`, { method: 'POST' }),
  getWorks: (orderId) => apiFetch(`/orders/${orderId}/works`),
  getSpareParts: (orderId) => apiFetch(`/orders/${orderId}/spare-parts`),
};

// Clients API
export const clientsAPI = {
  getAll: () => apiFetch('/clients'),
  getById: (id) => apiFetch(`/clients/${id}`),
  create: (data) => apiFetch('/clients', { method: 'POST', body: data }),
  update: (id, data) => apiFetch(`/clients/${id}`, { method: 'PUT', body: data }),
  delete: (id) => apiFetch(`/clients/${id}`, { method: 'DELETE' }),
};

// Cars API
export const carsAPI = {
  getAll: () => apiFetch('/cars'),
  getById: (id) => apiFetch(`/cars/${id}`),
  create: (data) => apiFetch('/cars', { method: 'POST', body: data }),
  update: (id, data) => apiFetch(`/cars/${id}`, { method: 'PUT', body: data }),
  delete: (id) => apiFetch(`/cars/${id}`, { method: 'DELETE' }),
};

// Employees API
export const employeesAPI = {
  getAll: () => apiFetch('/employees'),
  getById: (id) => apiFetch(`/employees/${id}`),
  update: (id, data) => apiFetch(`/employees/${id}`, { method: 'PUT', body: data }),
  delete: (id) => apiFetch(`/employees/${id}`, { method: 'DELETE' }),
};

// STO API
export const stoAPI = {
  getAll: () => apiFetch('/sto'),
  getById: (id) => apiFetch(`/sto/${id}`),
  create: (data) => apiFetch('/sto', { method: 'POST', body: data }),
  update: (id, data) => apiFetch(`/sto/${id}`, { method: 'PUT', body: data }),
  delete: (id) => apiFetch(`/sto/${id}`, { method: 'DELETE' }),
};

// Works API
export const worksAPI = {
  getAll: () => apiFetch('/works'),
  getById: (id) => apiFetch(`/works/${id}`),
  create: (data) => apiFetch('/works', { method: 'POST', body: data }),
  update: (id, data) => apiFetch(`/works/${id}`, { method: 'PUT', body: data }),
  delete: (id) => apiFetch(`/works/${id}`, { method: 'DELETE' }),
};

// Order Works API
export const orderWorksAPI = {
  getAll: () => apiFetch('/order-works'),
  create: (data) => apiFetch('/order-works', { method: 'POST', body: data }),
  update: (id, data) => apiFetch(`/order-works/${id}`, { method: 'PUT', body: data }),
  delete: (id) => apiFetch(`/order-works/${id}`, { method: 'DELETE' }),
};

// Spare Parts API
export const sparePartsAPI = {
  getAll: () => apiFetch('/spare-parts'),
  getById: (id) => apiFetch(`/spare-parts/${id}`),
  create: (data) => apiFetch('/spare-parts', { method: 'POST', body: data }),
  update: (id, data) => apiFetch(`/spare-parts/${id}`, { method: 'PUT', body: data }),
  delete: (id) => apiFetch(`/spare-parts/${id}`, { method: 'DELETE' }),
};

// Order Spare Parts API
export const orderSparePartsAPI = {
  getAll: () => apiFetch('/order-spare-parts'),
  create: (data) => apiFetch('/order-spare-parts', { method: 'POST', body: data }),
  update: (id, data) => apiFetch(`/order-spare-parts/${id}`, { method: 'PUT', body: data }),
  delete: (id) => apiFetch(`/order-spare-parts/${id}`, { method: 'DELETE' }),
};

// Schedules API
export const schedulesAPI = {
  getAll: () => apiFetch('/schedules'),
  getById: (id) => apiFetch(`/schedules/${id}`),
  create: (data) => apiFetch('/schedules', { method: 'POST', body: data }),
  update: (id, data) => apiFetch(`/schedules/${id}`, { method: 'PUT', body: data }),
  delete: (id) => apiFetch(`/schedules/${id}`, { method: 'DELETE' }),
};

// Order Status API
export const orderStatusAPI = {
  getAll: () => apiFetch('/order-status'),
  create: (data) => apiFetch('/order-status', { method: 'POST', body: data }),
  update: (id, data) => apiFetch(`/order-status/${id}`, { method: 'PUT', body: data }),
  delete: (id) => apiFetch(`/order-status/${id}`, { method: 'DELETE' }),
};

// Employee Status API
export const employeeStatusAPI = {
  getAll: () => apiFetch('/employee-status'),
  create: (data) => apiFetch('/employee-status', { method: 'POST', body: data }),
  update: (id, data) => apiFetch(`/employee-status/${id}`, { method: 'PUT', body: data }),
  delete: (id) => apiFetch(`/employee-status/${id}`, { method: 'DELETE' }),
};

// Roles API
export const rolesAPI = {
  getAll: () => apiFetch('/roles'),
  getById: (id) => apiFetch(`/roles/${id}`),
  create: (data) => apiFetch('/roles', { method: 'POST', body: data }),
  update: (id, data) => apiFetch(`/roles/${id}`, { method: 'PUT', body: data }),
  delete: (id) => apiFetch(`/roles/${id}`, { method: 'DELETE' }),
};

// Reports API
export const reportsAPI = {
  getFinancialReport: async () => {
    const { username, password } = getAuth();
    const params = new URLSearchParams({ username, password });
    
    const response = await fetch(`${API_BASE_URL}/reports/orders/pdf?${params}`);
    
    if (!response.ok) {
      throw new Error('Failed to generate report');
    }
    
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'financial_report.pdf';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  },
};
