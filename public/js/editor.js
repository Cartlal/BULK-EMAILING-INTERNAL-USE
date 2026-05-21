/**
 * Editor.js - Rich text email editor, template management, and email sending
 */

// ─── Editor Toolbar ──────────────────────────────────────
const editorToolbar = document.getElementById('editorToolbar');
const emailEditor = document.getElementById('emailEditor');

// Toolbar buttons
editorToolbar?.addEventListener('click', (e) => {
  const btn = e.target.closest('.toolbar-btn');
  if (!btn) return;

  const cmd = btn.dataset.cmd;
  if (cmd) {
    e.preventDefault();
    document.execCommand(cmd, false, null);
    emailEditor?.focus();
  }
});

// Insert link button
document.getElementById('insertLinkBtn')?.addEventListener('click', (e) => {
  e.preventDefault();
  const url = prompt('Enter URL:', 'https://');
  if (url) {
    document.execCommand('createLink', false, url);
    emailEditor?.focus();
  }
});

// Variable chips
document.querySelectorAll('.var-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    const variable = chip.dataset.var;
    if (emailEditor) {
      emailEditor.focus();

      // Insert at cursor position
      const selection = window.getSelection();
      if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const node = document.createTextNode(variable);
        range.deleteContents();
        range.insertNode(node);
        range.setStartAfter(node);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
      } else {
        emailEditor.innerHTML += variable;
      }
    }
  });
});

// ─── Link Mode Toggle ────────────────────────────────────
const commonLinkBtn = document.getElementById('commonLinkBtn');
const uniqueLinkBtn = document.getElementById('uniqueLinkBtn');
const commonLinkGroup = document.getElementById('commonLinkGroup');
const uniqueLinkGroup = document.getElementById('uniqueLinkGroup');

commonLinkBtn?.addEventListener('click', () => {
  commonLinkBtn.classList.add('active');
  uniqueLinkBtn.classList.remove('active');
  commonLinkGroup?.classList.remove('hidden');
  uniqueLinkGroup?.classList.add('hidden');
});

uniqueLinkBtn?.addEventListener('click', () => {
  uniqueLinkBtn.classList.add('active');
  commonLinkBtn.classList.remove('active');
  uniqueLinkGroup?.classList.remove('hidden');
  commonLinkGroup?.classList.add('hidden');
});

// ─── Load Default Template ───────────────────────────────
const defaultTemplate = `<p>Dear Student,</p>
<p>You are invited to attend the online coding assessment conducted by KLE Technological University.</p>
<p><strong>Student ID:</strong> {{srn}}<br>
<strong>Email:</strong> {{email}}</p>
<p><strong>HackerRank Test Link:</strong><br>
<a href="{{link}}">{{link}}</a></p>
<p><strong>Deadline:</strong> {{deadline}}</p>
<p><strong>Instructions:</strong></p>
<ul>
<li>Use your university email to login</li>
<li>Complete the test before the deadline</li>
<li>Do not use any unfair means during the test</li>
<li>Ensure stable internet connectivity</li>
</ul>
<p>For any queries, contact the administration office.</p>
<p>Best Regards,<br>
<strong>KLE Technological University</strong><br>
Hubli-Dharwad, Karnataka</p>`;

document.getElementById('loadTemplateBtn')?.addEventListener('click', () => {
  if (emailEditor) {
    if (emailEditor.innerHTML.trim() && !confirm('This will replace current content. Continue?')) {
      return;
    }
    emailEditor.innerHTML = defaultTemplate;
    document.getElementById('emailSubject').value = 'Online Coding Assessment Invitation';
    showToast('Template loaded', 'success');
  }
});

// ─── Email Preview ───────────────────────────────────────
const previewModal = document.getElementById('previewModal');

document.getElementById('previewBtn')?.addEventListener('click', async () => {
  const subject = document.getElementById('emailSubject')?.value || '';
  const htmlBody = emailEditor?.innerHTML || '';

  if (!subject || !htmlBody.trim()) {
    showToast('Please enter subject and email body', 'error');
    return;
  }

  const isUnique = uniqueLinkBtn?.classList.contains('active');
  const commonLink = document.getElementById('commonLink')?.value || '';
  const deadline = document.getElementById('deadline')?.value || '';

  const variables = {};
  if (!isUnique && commonLink) variables.link = commonLink;
  if (deadline) {
    variables.deadline = new Date(deadline).toLocaleString('en-IN', {
      year: 'numeric', month: 'long', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  try {
    const res = await apiFetch('/api/email/preview', {
      method: 'POST',
      body: JSON.stringify({ subject, htmlBody, variables }),
    });

    const data = await res.json();

    if (data.success) {
      document.getElementById('previewSubject').textContent = data.preview.subject;
      document.getElementById('previewBody').innerHTML = data.preview.body;
      previewModal?.classList.add('show');
    } else {
      showToast(data.error || 'Preview failed', 'error');
    }
  } catch (error) {
    showToast('Preview failed', 'error');
  }
});

// Close preview modal
document.getElementById('closePreviewModal')?.addEventListener('click', () => {
  previewModal?.classList.remove('show');
});

document.getElementById('closePreviewBtn')?.addEventListener('click', () => {
  previewModal?.classList.remove('show');
});

previewModal?.addEventListener('click', (e) => {
  if (e.target === previewModal) previewModal.classList.remove('show');
});

// ─── Send Emails ─────────────────────────────────────────
document.getElementById('sendEmailBtn')?.addEventListener('click', async () => {
  const students = window.appState.students;

  if (students.length === 0) {
    showToast('No students to send emails to', 'error');
    return;
  }

  const subject = document.getElementById('emailSubject')?.value?.trim();
  const htmlBody = emailEditor?.innerHTML?.trim();

  if (!subject) {
    showToast('Please enter an email subject', 'error');
    return;
  }

  if (!htmlBody) {
    showToast('Please compose the email body', 'error');
    return;
  }

  if (!confirm(`Send email to ${students.length} students?`)) return;

  // Prepare variables
  const isUnique = uniqueLinkBtn?.classList.contains('active');
  const commonLink = document.getElementById('commonLink')?.value || '';
  const deadline = document.getElementById('deadline')?.value || '';
  const uniqueLinksText = document.getElementById('uniqueLinks')?.value || '';

  const variables = {};
  if (!isUnique && commonLink) variables.link = commonLink;
  if (deadline) {
    variables.deadline = new Date(deadline).toLocaleString('en-IN', {
      year: 'numeric', month: 'long', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  const uniqueLinks = isUnique
    ? uniqueLinksText.split('\n').map((l) => l.trim()).filter((l) => l)
    : [];

  // Show progress UI
  const sendingProgress = document.getElementById('sendingProgress');
  const sendComplete = document.getElementById('sendComplete');
  const sendBtn = document.getElementById('sendEmailBtn');
  const scheduleBtn = document.getElementById('scheduleEmailBtn');

  sendBtn.disabled = true;
  scheduleBtn.disabled = true;
  sendingProgress?.classList.remove('hidden');
  sendComplete?.classList.add('hidden');

  try {
    // Use SSE for progress tracking
    const response = await fetch('/api/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        students,
        subject,
        htmlBody,
        variables,
        useUniqueLinks: isUnique,
        uniqueLinks,
      }),
    });

    if (response.status === 401) {
      window.location.href = '/login';
      return;
    }

    // Read SSE stream
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n\n');
      buffer = lines.pop(); // Keep incomplete chunk

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.substring(6));
            handleProgress(data);
          } catch (e) {
            // Skip malformed data
          }
        }
      }
    }
  } catch (error) {
    showToast('Failed to send emails', 'error');
    sendingProgress?.classList.add('hidden');
    sendBtn.disabled = false;
    scheduleBtn.disabled = false;
  }
});

function handleProgress(data) {
  const progressFill = document.getElementById('progressFill');
  const progressPercent = document.getElementById('progressPercent');
  const progressLabel = document.getElementById('progressLabel');
  const progressSent = document.getElementById('progressSent');
  const progressFailed = document.getElementById('progressFailed');
  const progressRemaining = document.getElementById('progressRemaining');
  const currentSending = document.getElementById('currentSending');

  if (data.type === 'progress') {
    if (progressFill) progressFill.style.width = `${data.percent}%`;
    if (progressPercent) progressPercent.textContent = `${data.percent}%`;
    if (progressLabel) progressLabel.textContent = `Sending ${data.current} of ${data.total}...`;
    if (progressSent) progressSent.textContent = data.sent;
    if (progressFailed) progressFailed.textContent = data.failed;
    if (progressRemaining) progressRemaining.textContent = data.total - data.current;
    if (currentSending) currentSending.textContent = `Currently sending to: ${data.currentEmail}`;
  }

  if (data.type === 'complete') {
    const sendingProgress = document.getElementById('sendingProgress');
    const sendComplete = document.getElementById('sendComplete');
    const sendSummaryText = document.getElementById('sendSummaryText');
    const retryFailedBtn = document.getElementById('retryFailedBtn');

    sendingProgress?.classList.add('hidden');
    sendComplete?.classList.remove('hidden');

    if (sendSummaryText) {
      sendSummaryText.textContent = `${data.sent} sent successfully, ${data.failed} failed out of ${data.total} emails.`;
    }

    // Update global stats
    window.appState.totalSent += data.sent;
    window.appState.totalFailed += data.failed;
    window.appState.lastBatchId = data.batchId;
    updateStats();

    // Show retry button if there were failures
    if (data.failed > 0 && retryFailedBtn) {
      retryFailedBtn.style.display = 'inline-flex';
      retryFailedBtn.onclick = () => retryFailed(data.batchId);
    }

    showToast(
      `Sending complete: ${data.sent} sent, ${data.failed} failed`,
      data.failed > 0 ? 'error' : 'success'
    );
  }

  if (data.type === 'error') {
    showToast(`Error: ${data.error}`, 'error');
    document.getElementById('sendingProgress')?.classList.add('hidden');
  }
}

// ─── Retry Failed ────────────────────────────────────────
async function retryFailed(batchId) {
  if (!confirm('Retry sending to failed email addresses?')) return;

  const sendComplete = document.getElementById('sendComplete');
  const sendingProgress = document.getElementById('sendingProgress');

  sendComplete?.classList.add('hidden');
  sendingProgress?.classList.remove('hidden');

  try {
    const response = await fetch('/api/email/retry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ batchId }),
    });

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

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
    sendingProgress?.classList.add('hidden');
  }
}

// ─── Compose New Email ───────────────────────────────────
document.getElementById('newEmailBtn')?.addEventListener('click', () => {
  document.getElementById('sendComplete')?.classList.add('hidden');
  document.getElementById('sendingProgress')?.classList.add('hidden');

  const sendBtn = document.getElementById('sendEmailBtn');
  const scheduleBtn = document.getElementById('scheduleEmailBtn');
  if (sendBtn) sendBtn.disabled = window.appState.students.length === 0;
  if (scheduleBtn) scheduleBtn.disabled = window.appState.students.length === 0;

  // Reset progress UI
  document.getElementById('progressFill').style.width = '0%';
  document.getElementById('progressPercent').textContent = '0%';
  document.getElementById('progressSent').textContent = '0';
  document.getElementById('progressFailed').textContent = '0';
});

// ─── Schedule Email ──────────────────────────────────────
document.getElementById('scheduleEmailBtn')?.addEventListener('click', async () => {
  const students = window.appState.students;
  const subject = document.getElementById('emailSubject')?.value?.trim();
  const htmlBody = emailEditor?.innerHTML?.trim();
  const scheduleTime = document.getElementById('scheduleTime')?.value;

  if (!students.length) {
    showToast('No students to send to', 'error');
    return;
  }

  if (!subject || !htmlBody) {
    showToast('Please fill in subject and email body', 'error');
    return;
  }

  if (!scheduleTime) {
    showToast('Please select a scheduled time', 'error');
    return;
  }

  const scheduledDate = new Date(scheduleTime);
  if (scheduledDate <= new Date()) {
    showToast('Scheduled time must be in the future', 'error');
    return;
  }

  const isUnique = uniqueLinkBtn?.classList.contains('active');
  const commonLink = document.getElementById('commonLink')?.value || '';
  const deadline = document.getElementById('deadline')?.value || '';
  const variables = {};
  if (!isUnique && commonLink) variables.link = commonLink;
  if (deadline) {
    variables.deadline = new Date(deadline).toLocaleString('en-IN', {
      year: 'numeric', month: 'long', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  try {
    const res = await apiFetch('/api/email/schedule', {
      method: 'POST',
      body: JSON.stringify({
        students,
        subject,
        htmlBody,
        variables,
        scheduledTime: scheduledDate.toISOString(),
      }),
    });

    const data = await res.json();

    if (data.success) {
      showToast(`Email scheduled for ${scheduledDate.toLocaleString()}`, 'success');
    } else {
      showToast(data.error || 'Scheduling failed', 'error');
    }
  } catch (error) {
    showToast('Scheduling failed', 'error');
  }
});
