/**
 * Upload.js - File upload, manual SRN input, and student list management
 */

// ─── File Upload ─────────────────────────────────────────
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const fileInfo = document.getElementById('fileInfo');
const fileName = document.getElementById('fileName');
const fileRemove = document.getElementById('fileRemove');
const uploadBtn = document.getElementById('uploadBtn');
const manualSRNs = document.getElementById('manualSRNs');
const manualBtn = document.getElementById('manualBtn');
const saveStudentsDbBtn = document.getElementById('saveStudentsDbBtn');

let selectedFile = null;

// Click to browse
uploadArea?.addEventListener('click', () => fileInput?.click());

// File selected
fileInput?.addEventListener('change', (e) => {
  if (e.target.files.length > 0) {
    selectFile(e.target.files[0]);
  }
});

// Drag and drop
uploadArea?.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadArea.classList.add('drag-over');
});

uploadArea?.addEventListener('dragleave', (e) => {
  e.preventDefault();
  uploadArea.classList.remove('drag-over');
});

uploadArea?.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadArea.classList.remove('drag-over');
  if (e.dataTransfer.files.length > 0) {
    selectFile(e.dataTransfer.files[0]);
  }
});

function selectFile(file) {
  const allowedTypes = ['.csv', '.txt', '.xlsx', '.xls'];
  const ext = '.' + file.name.split('.').pop().toLowerCase();

  if (!allowedTypes.includes(ext)) {
    showToast(`Invalid file type: ${ext}. Use CSV, TXT, or XLSX.`, 'error');
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    showToast('File too large. Maximum size is 5MB.', 'error');
    return;
  }

  selectedFile = file;
  fileName.textContent = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
  fileInfo.classList.add('show');
  uploadBtn.disabled = false;
}

// Remove file
fileRemove?.addEventListener('click', (e) => {
  e.stopPropagation();
  clearFile();
});

function clearFile() {
  selectedFile = null;
  fileInput.value = '';
  fileInfo.classList.remove('show');
  uploadBtn.disabled = true;
}

// ─── Process File Upload ─────────────────────────────────
uploadBtn?.addEventListener('click', async () => {
  if (!selectedFile) return;

  uploadBtn.disabled = true;
  uploadBtn.innerHTML = '<i class="bi bi-hourglass-split"></i> Processing...';

  try {
    const formData = new FormData();
    formData.append('file', selectedFile);

    const res = await fetch('/api/upload/file', {
      method: 'POST',
      body: formData,
    });

    if (res.status === 401) {
      window.location.href = '/login';
      return;
    }

    const data = await res.json();

    if (res.ok && data.success) {
      showToast(`Processed ${data.data.summary.total} entries. ${data.data.summary.valid} valid.`, 'success');
      displayResults(data.data);
      clearFile();
    } else {
      showToast(data.error || 'Failed to process file', 'error');
    }
  } catch (error) {
    showToast('Upload failed. Please try again.', 'error');
  } finally {
    uploadBtn.disabled = false;
    uploadBtn.innerHTML = '<i class="bi bi-upload"></i> Process File';
  }
});

// ─── Process Manual Input ────────────────────────────────
manualBtn?.addEventListener('click', async () => {
  const input = manualSRNs?.value?.trim();
  if (!input) {
    showToast('Please enter at least one SRN', 'error');
    return;
  }

  manualBtn.disabled = true;
  manualBtn.innerHTML = '<i class="bi bi-hourglass-split"></i> Processing...';

  try {
    const res = await apiFetch('/api/upload/manual', {
      method: 'POST',
      body: JSON.stringify({ srns: input }),
    });

    const data = await res.json();

    if (res.ok && data.success) {
      showToast(`Processed ${data.data.summary.total} entries. ${data.data.summary.valid} valid.`, 'success');
      displayResults(data.data);
      manualSRNs.value = '';
    } else {
      showToast(data.error || 'Failed to process input', 'error');
    }
  } catch (error) {
    showToast('Processing failed. Please try again.', 'error');
  } finally {
    manualBtn.disabled = false;
    manualBtn.innerHTML = '<i class="bi bi-check-circle"></i> Process SRNs';
  }
});

// ─── Display Upload Results ──────────────────────────────
function displayResults(data) {
  const container = document.getElementById('uploadResult');
  const tbody = document.getElementById('resultTableBody');

  if (!container || !tbody) return;

  // Update summary stats
  document.getElementById('resultTotal').textContent = data.summary.total;
  document.getElementById('resultValid').textContent = data.summary.valid;
  document.getElementById('resultDuplicates').textContent = data.summary.duplicates;
  document.getElementById('resultInvalid').textContent = data.summary.invalid;

  // Build table rows
  let rows = '';
  let idx = 1;

  data.students.forEach((s) => {
    rows += `<tr>
      <td>${idx++}</td>
      <td class="mono">${s.srn}</td>
      <td class="mono">${s.email}</td>
      <td><span class="badge badge-success"><i class="bi bi-check2"></i> Valid</span></td>
    </tr>`;
  });

  data.duplicates.forEach((d) => {
    rows += `<tr>
      <td>${idx++}</td>
      <td class="mono">${d}</td>
      <td>—</td>
      <td><span class="badge badge-warning"><i class="bi bi-files"></i> Duplicate</span></td>
    </tr>`;
  });

  data.invalid.forEach((inv) => {
    rows += `<tr>
      <td>${idx++}</td>
      <td class="mono">${inv.srn}</td>
      <td style="font-size: 0.75rem; color: var(--danger);">${inv.reason}</td>
      <td><span class="badge badge-danger"><i class="bi bi-x"></i> Invalid</span></td>
    </tr>`;
  });

  tbody.innerHTML = rows;
  container.classList.remove('hidden');

  // Store results for adding to student list
  window.appState.lastResults = data;
}

// ─── Add to Student List ─────────────────────────────────
document.getElementById('addToListBtn')?.addEventListener('click', () => {
  const results = window.appState.lastResults;
  if (!results || !results.students.length) {
    showToast('No valid students to add', 'error');
    return;
  }

  // Merge with existing, avoiding duplicates
  const existingSRNs = new Set(window.appState.students.map((s) => s.srn));
  let added = 0;

  results.students.forEach((s) => {
    if (!existingSRNs.has(s.srn)) {
      window.appState.students.push(s);
      existingSRNs.add(s.srn);
      added++;
    }
  });

  showToast(`Added ${added} students. Total: ${window.appState.students.length}`, 'success');
  updateStats();

  // Clear results
  document.getElementById('uploadResult')?.classList.add('hidden');
  window.appState.lastResults = null;
});

// ─── Student List Table ──────────────────────────────────
function refreshStudentTable(filter = '') {
  const tbody = document.getElementById('studentTableBody');
  const emptyState = document.getElementById('studentListEmpty');
  const tableContainer = document.getElementById('studentTableContainer');
  const footer = document.getElementById('studentFooter');

  if (!tbody) return;

  const students = window.appState.students;
  const filtered = filter
    ? students.filter(
        (s) =>
          s.srn.toLowerCase().includes(filter.toLowerCase()) ||
          s.email.toLowerCase().includes(filter.toLowerCase())
      )
    : students;

  if (students.length === 0) {
    emptyState?.classList.remove('hidden');
    tableContainer?.classList.add('hidden');
    footer?.classList.add('hidden');
    return;
  }

  emptyState?.classList.add('hidden');
  tableContainer?.classList.remove('hidden');
  footer?.classList.remove('hidden');

  let rows = '';
  filtered.forEach((s, i) => {
    rows += `<tr>
      <td>${i + 1}</td>
      <td class="mono">${s.srn}</td>
      <td class="mono">${s.email}</td>
      <td>
        <button class="btn btn-sm btn-danger" style="padding: 0.25rem 0.5rem;" onclick="removeStudent('${s.srn}')" title="Remove">
          <i class="bi bi-trash3"></i>
        </button>
      </td>
    </tr>`;
  });

  tbody.innerHTML = rows;
  document.getElementById('showingCount').textContent = filtered.length;
}

// Search students
document.getElementById('studentSearch')?.addEventListener('input', (e) => {
  refreshStudentTable(e.target.value);
});

// Remove a student
function removeStudent(srn) {
  window.appState.students = window.appState.students.filter((s) => s.srn !== srn);
  refreshStudentTable(document.getElementById('studentSearch')?.value || '');
  updateStats();
  showToast('Student removed', 'info');
}

// Clear all students
document.getElementById('clearStudentsBtn')?.addEventListener('click', () => {
  if (window.appState.students.length === 0) return;
  if (confirm('Are you sure you want to clear all students?')) {
    window.appState.students = [];
    refreshStudentTable();
    updateStats();
    showToast('Student list cleared', 'info');
  }
});

// Download CSV
document.getElementById('downloadCSVBtn')?.addEventListener('click', () => {
  const students = window.appState.students;
  if (students.length === 0) {
    showToast('No students to download', 'error');
    return;
  }

  const csv = 'SRN,Email\n' + students.map((s) => `${s.srn},${s.email}`).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'student_emails.csv';
  a.click();
  URL.revokeObjectURL(url);
  showToast('CSV downloaded', 'success');
});

// Save to Database
saveStudentsDbBtn?.addEventListener('click', async () => {
  const students = window.appState.students;
  if (students.length === 0) {
    showToast('No students to save', 'error');
    return;
  }

  try {
    saveStudentsDbBtn.disabled = true;
    saveStudentsDbBtn.innerHTML = '<i class="bi bi-hourglass-split"></i> Saving...';

    const res = await apiFetch('/api/upload/save', {
      method: 'POST',
      body: JSON.stringify({ students }),
    });

    const data = await res.json();
    if (res.ok && data.success) {
      showToast(data.message, 'success');
    } else {
      showToast(data.error || 'Failed to save students to database', 'error');
    }
  } catch (error) {
    showToast('Error saving students. Check console.', 'error');
    console.error('Save to DB Error:', error);
  } finally {
    saveStudentsDbBtn.disabled = false;
    saveStudentsDbBtn.innerHTML = '<i class="bi bi-cloud-check"></i> Save';
  }
});

// Fetch Saved Students on Load
async function fetchSavedStudents() {
  try {
    const res = await apiFetch('/api/upload/students');
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.students && data.students.length > 0) {
        window.appState.students = data.students;
        refreshStudentTable();
        updateStats();
      }
    }
  } catch (err) {
    console.error('Failed to load saved students on init', err);
  }
}

// Call on load
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(fetchSavedStudents, 500); // slight delay to ensure auth
});

// Go to compose
document.getElementById('goComposeBtn')?.addEventListener('click', () => {
  navigateTo('compose');
});

// ─── Update Compose Recipients ───────────────────────────
function updateComposeRecipients() {
  const count = document.getElementById('composeRecipientCount');
  const sendBtn = document.getElementById('sendEmailBtn');
  const scheduleBtn = document.getElementById('scheduleEmailBtn');

  if (count) count.textContent = window.appState.students.length;

  const hasRecipients = window.appState.students.length > 0;
  if (sendBtn) sendBtn.disabled = !hasRecipients;
  if (scheduleBtn) scheduleBtn.disabled = !hasRecipients;
}
