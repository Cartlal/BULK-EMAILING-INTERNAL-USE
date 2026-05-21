/**
 * Email Controller - Handle email sending, preview, retry, and logs
 */

const {
  sendBulkEmails,
  retryFailedEmails,
  scheduleEmail,
  cancelScheduledEmail,
  getScheduledEmails,
  getEmailLogs,
  getFailedEmails,
  previewEmail,
} = require('../services/emailService');
const { validateEmailSubject, validateEmailBody } = require('../utils/validators');
const { generateCSV } = require('../utils/helpers');

/**
 * POST /api/email/send
 * Send bulk emails with SSE progress
 */
async function sendEmails(req, res) {
  try {
    const { students, subject, htmlBody, variables, useUniqueLinks, uniqueLinks } = req.body;

    // Validate inputs
    if (!students || !Array.isArray(students) || students.length === 0) {
      return res.status(400).json({ error: 'No students provided' });
    }

    const subjectCheck = validateEmailSubject(subject);
    if (!subjectCheck.valid) {
      return res.status(400).json({ error: subjectCheck.reason });
    }

    const bodyCheck = validateEmailBody(htmlBody);
    if (!bodyCheck.valid) {
      return res.status(400).json({ error: bodyCheck.reason });
    }

    // Set up SSE for progress tracking
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });

    // Send progress updates via SSE
    const onProgress = (progress) => {
      res.write(`data: ${JSON.stringify({ type: 'progress', ...progress })}\n\n`);
    };

    // Send emails
    const results = await sendBulkEmails({
      students,
      subject,
      htmlBody,
      variables: variables || {},
      useUniqueLinks: useUniqueLinks || false,
      uniqueLinks: uniqueLinks || [],
      onProgress,
    });

    // Send final result
    res.write(`data: ${JSON.stringify({ type: 'complete', ...results })}\n\n`);
    res.end();
  } catch (error) {
    console.error('Email send error:', error);
    // If headers already sent (SSE started), send error through SSE
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ type: 'error', error: error.message })}\n\n`);
      res.end();
    } else {
      return res.status(500).json({ error: `Failed to send emails: ${error.message}` });
    }
  }
}

/**
 * POST /api/email/preview
 * Preview rendered email template
 */
function preview(req, res) {
  try {
    const { subject, htmlBody, student, variables } = req.body;

    if (!subject || !htmlBody) {
      return res.status(400).json({ error: 'Subject and body are required' });
    }

    const sampleStudent = student || { srn: '02FE25BCS044', email: '02fe25bcs044@kletech.ac.in' };
    const result = previewEmail(htmlBody, subject, sampleStudent, variables || {});

    return res.json({ success: true, preview: result });
  } catch (error) {
    return res.status(500).json({ error: `Preview failed: ${error.message}` });
  }
}

/**
 * POST /api/email/retry
 * Retry failed emails from a batch
 */
async function retry(req, res) {
  try {
    const { batchId } = req.body;

    if (!batchId) {
      return res.status(400).json({ error: 'Batch ID is required' });
    }

    // Set up SSE
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });

    const onProgress = (progress) => {
      res.write(`data: ${JSON.stringify({ type: 'progress', ...progress })}\n\n`);
    };

    const results = await retryFailedEmails(batchId, onProgress);

    res.write(`data: ${JSON.stringify({ type: 'complete', ...results })}\n\n`);
    res.end();
  } catch (error) {
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ type: 'error', error: error.message })}\n\n`);
      res.end();
    } else {
      return res.status(500).json({ error: error.message });
    }
  }
}

/**
 * GET /api/email/logs
 * Get email sending logs
 */
async function logs(req, res) {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const emailLogs = await getEmailLogs(limit);
    return res.json({ success: true, logs: emailLogs });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch logs' });
  }
}

/**
 * POST /api/email/schedule
 * Schedule email for future sending
 */
async function schedule(req, res) {
  try {
    const { students, subject, htmlBody, variables, scheduledTime } = req.body;

    if (!scheduledTime) {
      return res.status(400).json({ error: 'Scheduled time is required' });
    }

    if (!students || students.length === 0) {
      return res.status(400).json({ error: 'No students provided' });
    }

    const scheduleId = await scheduleEmail(
      { students, subject, htmlBody, variables },
      scheduledTime
    );

    return res.json({
      success: true,
      message: 'Email scheduled successfully',
      scheduleId,
      scheduledTime,
    });
  } catch (error) {
    return res.status(500).json({ error: `Scheduling failed: ${error.message}` });
  }
}

/**
 * GET /api/email/scheduled
 * Get all scheduled emails
 */
async function getScheduled(req, res) {
  try {
    const scheduled = await getScheduledEmails();
    return res.json({ success: true, scheduled });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch scheduled emails' });
  }
}

/**
 * DELETE /api/email/schedule/:id
 * Cancel a scheduled email
 */
async function cancelSchedule(req, res) {
  try {
    const { id } = req.params;
    const cancelled = await cancelScheduledEmail(id);

    if (cancelled) {
      return res.json({ success: true, message: 'Schedule cancelled' });
    }
    return res.status(404).json({ error: 'Scheduled email not found' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to cancel scheduled email' });
  }
}

/**
 * GET /api/email/download-list
 * Download student email list as CSV
 */
function downloadList(req, res) {
  try {
    const students = JSON.parse(req.query.students || '[]');

    if (students.length === 0) {
      return res.status(400).json({ error: 'No students to download' });
    }

    const csvContent = generateCSV(students);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=student_emails.csv');
    return res.send(csvContent);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to generate CSV' });
  }
}

/**
 * GET /api/email/failed/:batchId
 * Get failed emails for a batch
 */
function getFailed(req, res) {
  const { batchId } = req.params;
  const failed = getFailedEmails(batchId);

  if (!failed) {
    return res.status(404).json({ error: 'No failed emails found for this batch' });
  }

  return res.json({
    success: true,
    failed: failed.failed.map((f) => ({
      srn: f.student.srn,
      email: f.student.email,
      error: f.error,
    })),
  });
}

module.exports = {
  sendEmails,
  preview,
  retry,
  logs,
  schedule,
  getScheduled,
  cancelSchedule,
  downloadList,
  getFailed,
};
