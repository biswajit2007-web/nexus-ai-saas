document.addEventListener('DOMContentLoaded', async () => {
  const { getMe, apiCall, logout } = window.NexusAuth;
  
  const loginState = document.getElementById('login-state');
  const dashboardState = document.getElementById('dashboard-state');
  const loginForm = document.getElementById('admin-login-form');
  const loginError = document.getElementById('login-error');
  
  // Elements for stats
  const statUsers = document.getElementById('stat-users');
  const statMessages = document.getElementById('stat-messages');
  const statUnread = document.getElementById('stat-unread');
  const statSubs = document.getElementById('stat-subs');
  const statMrr = document.getElementById('stat-mrr');
  
  // Views
  const usersView = document.getElementById('view-users');
  const msgsView = document.getElementById('view-messages');
  
  async function checkAuth() {
    try {
      const res = await getMe();
      if (res.success && res.user.role === 'admin') {
        showDashboard();
      } else {
        showLogin();
      }
    } catch {
      showLogin();
    }
  }

  function showDashboard() {
    loginState.style.display = 'none';
    dashboardState.style.display = 'flex';
    loadStats();
    loadUsers();
    loadMessages();
  }

  function showLogin() {
    loginState.style.display = 'flex';
    dashboardState.style.display = 'none';
  }

  // Handle Login
  if(loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      loginError.style.display = 'none';
      const email = loginForm.email.value;
      const pass = loginForm.password.value;
      const btn = loginForm.querySelector('button');
      btn.innerText = 'Logging in...';
      
      try {
        const res = await window.NexusAuth.login(email, pass);
        if(res.user.role === 'admin') {
          showDashboard();
        } else {
          loginError.innerText = "Access denied. Admin role required.";
          loginError.style.display = 'block';
          logout();
        }
      } catch (err) {
        loginError.innerText = err.message || "Login failed";
        loginError.style.display = 'block';
      } finally {
        btn.innerText = 'Login';
      }
    });
  }

  // Load Admin Data
  async function loadStats() {
    const res = await apiCall('/admin/stats');
    if (res.success) {
      statUsers.innerText = res.data.totalUsers;
      statMessages.innerText = res.data.totalMessages;
      statUnread.innerText = res.data.unreadMessages;
      statSubs.innerText = res.data.newsletterSubs;
      statMrr.innerText = '$' + res.data.mrr.toLocaleString();
    }
  }

  async function loadUsers() {
    const res = await apiCall('/admin/users');
    if (res.success && usersView) {
      const html = res.data.map(u => `
        <div class="list-item">
          <div><strong>${u.name}</strong> (${u.email})</div>
          <div style="font-size:0.8rem; color:var(--muted)">Role: ${u.role} | Plan: ${u.plan} | Joined: ${new Date(u.created_at).toLocaleDateString()}</div>
        </div>
      `).join('');
      usersView.innerHTML = html || '<p class="muted">No users found.</p>';
    }
  }

  async function loadMessages() {
    const res = await apiCall('/admin/messages');
    if (res.success && msgsView) {
      const html = res.data.map(m => `
        <div class="list-item" style="border-left: 3px solid ${m.is_read ? 'transparent' : 'var(--primary)'}">
          <div style="display:flex; justify-content:space-between; margin-bottom:5px">
            <strong>${m.subject}</strong>
            <span style="font-size:0.8rem; color:var(--muted)">${new Date(m.created_at).toLocaleDateString()}</span>
          </div>
          <div style="font-size:0.8rem; margin-bottom:10px">From: ${m.name} (${m.email})</div>
          <div style="font-size:0.9rem; color:var(--muted)">${m.message}</div>
          ${!m.is_read ? `<button class="btn btn-ghost" style="padding:4px 10px; margin-top:10px; font-size:0.8rem" onclick="markRead('${m.id}')">Mark Read</button>` : ''}
        </div>
      `).join('');
      msgsView.innerHTML = html || '<p class="muted">No messages found.</p>';
    }
  }

  window.markRead = async (id) => {
    await apiCall(`/admin/messages/${id}/read`, 'PATCH');
    loadStats();
    loadMessages();
  }

  // Bind logout
  const logoutBtn = document.getElementById('admin-logout');
  if(logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      logout();
      showLogin();
    });
  }

  // Start
  checkAuth();
});
