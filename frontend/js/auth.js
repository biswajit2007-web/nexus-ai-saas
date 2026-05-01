const IS_DEV = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const API = IS_DEV && window.location.port !== '3001' ? 'http://localhost:3001/api' : `${window.location.origin}/api`;

// Store token
const setToken = t => localStorage.setItem('nexus_token', t);
const getToken = () => localStorage.getItem('nexus_token');
const removeToken = () => localStorage.removeItem('nexus_token');

// API helper
async function apiCall(endpoint, method = 'GET', body = null) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${API}${endpoint}`, opts);
  return res.json();
}

// Register
async function register(name, email, password) {
  const data = await apiCall('/auth/register', 'POST', { name, email, password });
  if (data.success) { setToken(data.token); return data; }
  throw new Error(data.message);
}

// Login
async function login(email, password) {
  const data = await apiCall('/auth/login', 'POST', { email, password });
  if (data.success) { setToken(data.token); return data; }
  throw new Error(data.message);
}

// Get current user
async function getMe() {
  return apiCall('/auth/me');
}

// Logout
function logout() {
  removeToken();
  window.location.href = 'index.html';
}

// Submit contact form
async function submitContact(name, email, subject, message) {
  return apiCall('/contact', 'POST', { name, email, subject, message });
}

// Newsletter signup
async function subscribeNewsletter(email) {
  return apiCall('/cms/newsletter', 'POST', { email });
}

// Check if logged in
function isLoggedIn() { return !!getToken(); }

window.NexusAuth = { register, login, logout, getMe, submitContact, subscribeNewsletter, isLoggedIn, apiCall };
