/**
 * Dashboard.js - Email logs, scheduled emails, and dashboard interactions
 */

// ─── Load Email Logs ─────────────────────────────────────
async function loadLogs() {
  const container = document.getElementById('logsContainer');
  const emptyState = document.getElementById('logsEmpty');

  if (!container) return;

  try {
    const res = await apiFetch('/api/email/logs');
    const data = await res.json();

    if (data.success && data.logs.length > 0) {
      emptyState?.classList.add('hidden');

      let html = '';
      data.logs.forEach((log) => {
        const sentPercent = log.total > 0 ? Math.round((log.sent / log.total) * 100) : 0;
        const statusClass = log.failed === 0 ? 'success' : log.sent === 0 ? 'danger' : 'warning';
        const statusText = log.failed === 0 ? 'All Sent' : `${log.failed} Failed`;
        const time = new Date(log.timestamp).toLocaleString('en-IN', {
          month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
        });

        html += `
          <div class="log-entry">
            <div class="log-entry-header">
              <span class="subject">${escapeHtml(log.subject || 'No Subject')}</span>
              <span class="time">${time}</span>
            </div>
            <div class="log-entry-stats">
              <span><span class="badge badge-info">${log.total} recipients</span></span>
              <span><span class="badge badge-success"><i class="bi bi-check2"></i> ${log.sent} sent</span></span>
              ${log.failed > 0 ? `<span><span class="badge badge-danger"><i class="bi bi-x"></i> ${log.failed} failed</span></span>` : ''}
              <span><span class="badge badge-${statusClass}">${statusText}</span></span>
            </div>
            ${log.failed > 0 && log.batchId ? `
              <div style="margin-top: 0.5rem;">
                <button class="btn btn-sm btn-outline" onclick="retryFromLog('${log.batchId}')">
                  <i class="bi bi-arrow-repeat"></i> Retry Failed
                </button>
              </div>
            ` : ''}
          </div>
        `;
      });

      container.innerHTML = html;
    } else {
      emptyState?.classList.remove('hidden');
      container.innerHTML = '';
    }
  } catch (error) {
    console.error('Failed to load logs:', error);
  }
}

// Retry from log
async function retryFromLog(batchId) {
  if (!confirm('Retry sending to failed email addresses?')) return;

  try {
    const response = await fetch('/api/email/retry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ batchId }),
    });

    // Navigate to compose to show progress
    navigateTo('compose');

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    const sendingProgress = document.getElementById('sendingProgress');
    const sendComplete = document.getElementById('sendComplete');
    sendingProgress?.classList.remove('hidden');
    sendComplete?.classList.add('hidden');

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n\n');
      buffer = lines.pop();

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.substring(6));
            handleProgress(data);
          } catch (e) {}
        }
      }
    }
  } catch (error) {
    showToast('Retry failed', 'error');
  }
}

document.getElementById('refreshLogsBtn')?.addEventListener('click', loadLogs);

// ─── Load Scheduled Emails ───────────────────────────────
async function loadScheduled() {
  const container = document.getElementById('scheduledContainer');
  const emptyState = document.getElementById('scheduledEmpty');
  const statScheduled = document.getElementById('statScheduled');

  if (!container) return;

  try {
    const res = await apiFetch('/api/email/scheduled');
    const data = await res.json();

    if (data.success && data.scheduled.length > 0) {
      emptyState?.classList.add('hidden');
      if (statScheduled) statScheduled.textContent = data.scheduled.length;

      let html = '';
      data.scheduled.forEach((item) => {
        const time = new Date(item.scheduledTime).toLocaleString('en-IN', {
          month: 'long', day: 'numeric', year: 'numeric',
          hour: '2-digit', minute: '2-digit',
        });

        html += `
          <div class="log-entry">
            <div class="log-entry-header">
              <span class="subject">${escapeHtml(item.subject || 'No Subject')}</span>
              <span class="badge badge-info">${item.status}</span>
            </div>
            <div class="log-entry-stats">
              <span><i class="bi bi-clock" style="color: var(--warning);"></i> ${time}</span>
              <span><i class="bi bi-people" style="color: var(--primary);"></i> ${item.recipientCount} recipients</span>
            </div>
            <div style="margin-top: 0.5rem;">
              <button class="btn btn-sm btn-danger" onclick="cancelSchedule('${item.id}')">
                <i class="bi bi-x-circle"></i> Cancel
              </button>
            </div>
          </div>
        `;
      });

      container.innerHTML = html;
    } else {
      emptyState?.classList.remove('hidden');
      container.innerHTML = '';
      if (statScheduled) statScheduled.textContent = '0';
    }
  } catch (error) {
    console.error('Failed to load scheduled:', error);
  }
}

// Cancel scheduled email
async function cancelSchedule(id) {
  if (!confirm('Cancel this scheduled email?')) return;

  try {
    const res = await apiFetch(`/api/email/schedule/${id}`, { method: 'DELETE' });
    const data = await res.json();

    if (data.success) {
      showToast('Schedule cancelled', 'success');
      loadScheduled();
    } else {
      showToast(data.error || 'Failed to cancel', 'error');
    }
  } catch (error) {
    showToast('Failed to cancel schedule', 'error');
  }
}

document.getElementById('refreshScheduledBtn')?.addEventListener('click', loadScheduled);

// ─── Utility: Escape HTML ────────────────────────────────
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
