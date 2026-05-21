/**
 * App.js - Core application logic
 * Theme management, navigation, authentication, and utility functions
 */

// ─── Global State ─────────────────────────────────────────
window.appState = {
  students: [],        // Array of { srn, email }
  lastResults: null,   // Last upload processing results
  lastBatchId: null,   // Last email send batch ID
  totalSent: 0,
  totalFailed: 0,
};

// ─── Theme Management ─────────────────────────────────────
(function initTheme() {
  const saved = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcons(saved);
})();

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
  updateThemeIcons(next);
}

function updateThemeIcons(theme) {
  const topbarIcon = document.querySelector('#themeToggle i');
  const settingsToggle = document.getElementById('darkModeToggle');

  if (topbarIcon) {
    topbarIcon.className = theme === 'dark' ? 'bi bi-sun-fill' : 'bi bi-moon-stars-fill';
  }
  if (settingsToggle) {
    settingsToggle.checked = theme === 'dark';
  }
}

document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);
document.getElementById('darkModeToggle')?.addEventListener('change', toggleTheme);

// ─── Sidebar Navigation ──────────────────────────────────
const navItems = document.querySelectorAll('.nav-item[data-section]');
const sections = document.querySelectorAll('.content-section');
const pageTitle = document.getElementById('pageTitle');

const sectionTitles = {
  upload: 'Upload SRNs',
  students: 'Student List',
  compose: 'Compose Email',
  logs: 'Email Logs',
  scheduled: 'Scheduled Emails',
  settings: 'Settings',
};

function navigateTo(sectionId) {
  // Update nav
  navItems.forEach((item) => item.classList.remove('active'));
  const activeNav = document.querySelector(`.nav-item[data-section="${sectionId}"]`);
  if (activeNav) activeNav.classList.add('active');

  // Update sections
  sections.forEach((s) => s.classList.remove('active'));
  const activeSection = document.getElementById(`section-${sectionId}`);
  if (activeSection) activeSection.classList.add('active');

  // Update title
  if (pageTitle) pageTitle.textContent = sectionTitles[sectionId] || sectionId;

  // Close mobile sidebar
  closeSidebar();

  // Trigger section-specific refresh
  if (sectionId === 'students') refreshStudentTable();
  if (sectionId === 'compose') updateComposeRecipients();
  if (sectionId === 'logs') loadLogs();
  if (sectionId === 'scheduled') loadScheduled();
}

navItems.forEach((item) => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    navigateTo(item.dataset.section);
  });
});

// ─── Mobile Sidebar ──────────────────────────────────────
const sidebar = document.getElementById('sidebar');
const menuToggle = document.getElementById('menuToggle');
const sidebarOverlay = document.getElementById('sidebarOverlay');

function openSidebar() {
  sidebar?.classList.add('open');
  sidebarOverlay?.classList.add('show');
}

function closeSidebar() {
  sidebar?.classList.remove('open');
  sidebarOverlay?.classList.remove('show');
}

menuToggle?.addEventListener('click', openSidebar);
sidebarOverlay?.addEventListener('click', closeSidebar);

// ─── Logout ──────────────────────────────────────────────
document.getElementById('logoutBtn')?.addEventListener('click', async () => {
  try {
    await fetch('/api/auth/logout', { method: 'POST' });
  } catch (e) {
    // Ignore logout errors
  }
  window.location.href = '/login';
});

// ─── Toast Notifications ─────────────────────────────────
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icons = {
    success: 'bi-check-circle-fill',
    error: 'bi-exclamation-circle-fill',
    info: 'bi-info-circle-fill',
  };

  toast.innerHTML = `
    <i class="bi ${icons[type] || icons.info}" style="font-size: 1.125rem; color: var(--${type === 'error' ? 'danger' : type === 'success' ? 'success' : 'primary'});"></i>
    <span>${message}</span>
    <button class="toast-close" onclick="this.parentElement.remove()"><i class="bi bi-x"></i></button>
  `;

  container.appendChild(toast);

  // Auto remove after 5s
  setTimeout(() => {
    toast.style.transition = 'all 0.3s ease';
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(30px)';
    setTimeout(() => toast.remove(), 300);
  }, 5000);
}

// ─── API Helper ──────────────────────────────────────────
async function apiFetch(url, options = {}) {
  try {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...options.headers },
      ...options,
    });

    if (res.status === 401) {
      window.location.href = '/login';
      return null;
    }

    return res;
  } catch (error) {
    showToast('Network error. Please check your connection.', 'error');
    throw error;
  }
}

// ─── Update Stats ────────────────────────────────────────
function updateStats() {
  const statStudents = document.getElementById('statStudents');
  const statSent = document.getElementById('statSent');
  const statFailed = document.getElementById('statFailed');
  const statScheduled = document.getElementById('statScheduled');
  const studentCount = document.getElementById('studentCount');

  if (statStudents) statStudents.textContent = window.appState.students.length;
  if (statSent) statSent.textContent = window.appState.totalSent;
  if (statFailed) statFailed.textContent = window.appState.totalFailed;

  // Update nav badge
  if (studentCount) {
    if (window.appState.students.length > 0) {
      studentCount.textContent = window.appState.students.length;
      studentCount.classList.remove('hidden');
    } else {
      studentCount.classList.add('hidden');
    }
  }
}

// ─── Initialize ──────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  updateStats();
});
