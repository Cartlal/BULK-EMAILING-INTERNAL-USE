/**
 * Email Service - Bulk email sending with progress tracking
 * Handles template rendering, sending queue, retry logic, and logging
 */

const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const cron = require('node-cron');
const { createTransporter } = require('../config/smtp');
const EmailLog = require('../models/EmailLog');
const ScheduledEmail = require('../models/ScheduledEmail');

// Keep failedEmails in memory for retry (temporary state)
const failedEmails = new Map(); // batchId -> [{ student, error }]
const activeJobs = new Map(); // scheduleId -> cron job

// We still keep the logs directory check in case other things use it, but logs go to DB
const LOGS_DIR = path.join(__dirname, '..', '..', 'logs');
if (!fs.existsSync(LOGS_DIR)) {
  fs.mkdirSync(LOGS_DIR, { recursive: true });
}

/**
 * Replace template variables in email body
 * Supported: {{srn}}, {{email}}, {{link}}, {{deadline}}, {{name}}
 * @param {string} template - HTML email body with placeholders
 * @param {object} student - Student object { srn, email }
 * @param {object} variables - Additional variables { link, deadline, etc. }
 * @returns {string} Rendered HTML
 */
function renderTemplate(template, student, variables = {}) {
  let rendered = template;
  rendered = rendered.replace(/\{\{srn\}\}/gi, student.srn);
  rendered = rendered.replace(/\{\{email\}\}/gi, student.email);

  // Replace custom variables
  for (const [key, value] of Object.entries(variables)) {
    const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'gi');
    rendered = rendered.replace(regex, value || '');
  }

  return rendered;
}

/**
 * Send bulk emails with progress tracking
 * @param {object} options
 * @param {Array} options.students - Array of { srn, email }
 * @param {string} options.subject - Email subject line
 * @param {string} options.htmlBody - HTML email body template
 * @param {object} options.variables - Template variables (link, deadline, etc.)
 * @param {boolean} options.useUniqueLinks - Whether each student gets a unique link
 * @param {string[]} options.uniqueLinks - Array of unique links (one per student)
 * @param {function} options.onProgress - Callback(progress) for real-time updates
 * @returns {Promise<object>} Send results
 */
async function sendBulkEmails({
  students,
  subject,
  htmlBody,
  variables = {},
  useUniqueLinks = false,
  uniqueLinks = [],
  onProgress,
}) {
  const batchId = uuidv4();
  const transporter = createTransporter();
  const results = {
    batchId,
    total: students.length,
    sent: 0,
    failed: 0,
    errors: [],
    startTime: new Date().toISOString(),
    endTime: null,
  };

  const failed = [];
  const fromAddress = `"${process.env.SMTP_FROM_NAME || 'KLE Tech University'}" <${process.env.SMTP_USER}>`;

  for (let i = 0; i < students.length; i++) {
    const student = students[i];

    try {
      // Prepare variables for this student
      const studentVars = { ...variables };

      if (useUniqueLinks && uniqueLinks[i]) {
        studentVars.link = uniqueLinks[i];
      }

      // Render template with student-specific data
      const renderedSubject = renderTemplate(subject, student, studentVars);
      const renderedBody = renderTemplate(htmlBody, student, studentVars);

      // Send email
      await transporter.sendMail({
        from: fromAddress,
        to: student.email,
        subject: renderedSubject,
        html: renderedBody,
      });

      results.sent++;
    } catch (error) {
      results.failed++;
      results.errors.push({
        srn: student.srn,
        email: student.email,
        error: error.message,
      });
      failed.push({ student, error: error.message });
    }

    // Report progress
    if (onProgress) {
      onProgress({
        batchId,
        current: i + 1,
        total: students.length,
        sent: results.sent,
        failed: results.failed,
        percent: Math.round(((i + 1) / students.length) * 100),
        currentEmail: student.email,
      });
    }

    // Small delay to prevent rate limiting
    if (i < students.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }

  results.endTime = new Date().toISOString();

  // Store failed emails for retry
  if (failed.length > 0) {
    failedEmails.set(batchId, {
      failed,
      subject,
      htmlBody,
      variables,
      useUniqueLinks,
    });
  }

  // Save log to MongoDB
  try {
    await EmailLog.create({
      batchId: results.batchId,
      subject,
      total: results.total,
      sent: results.sent,
      failed: results.failed,
      errors: results.errors,
      startTime: results.startTime,
      endTime: results.endTime,
    });
  } catch (err) {
    console.error('Failed to save log to MongoDB:', err);
  }

  // Close transporter pool
  transporter.close();

  return results;
}

/**
 * Retry failed emails from a batch
 * @param {string} batchId - The batch ID to retry
 * @param {function} onProgress - Progress callback
 * @returns {Promise<object>} Retry results
 */
async function retryFailedEmails(batchId, onProgress) {
  const batch = failedEmails.get(batchId);

  if (!batch) {
    throw new Error('No failed emails found for this batch');
  }

  const students = batch.failed.map((f) => f.student);

  const results = await sendBulkEmails({
    students,
    subject: batch.subject,
    htmlBody: batch.htmlBody,
    variables: batch.variables,
    useUniqueLinks: batch.useUniqueLinks,
    onProgress,
  });

  // Remove from failed if all succeeded
  if (results.failed === 0) {
    failedEmails.delete(batchId);
  }

  return results;
}

/**
 * Schedule email sending for a future time
 * @param {object} emailData - Email sending parameters
 * @param {string} scheduledTime - Cron expression or ISO date string
 * @returns {string} Schedule ID
 */
async function scheduleEmail(emailData, scheduledTime) {
  const scheduleId = uuidv4();

  // If it's an ISO date, convert to a one-time cron job
  const scheduledDate = new Date(scheduledTime);
  const minute = scheduledDate.getMinutes();
  const hour = scheduledDate.getHours();
  const day = scheduledDate.getDate();
  const month = scheduledDate.getMonth() + 1;
  const cronExpr = `${minute} ${hour} ${day} ${month} *`;

  try {
    // Save to DB
    await ScheduledEmail.create({
      scheduleId,
      scheduledTime,
      subject: emailData.subject,
      recipientCount: emailData.students.length,
      emailData,
    });
  } catch (err) {
    console.error('Failed to save scheduled email to DB:', err);
    throw err;
  }

  const job = cron.schedule(cronExpr, async () => {
    console.log(`⏰ Executing scheduled email: ${scheduleId}`);

    try {
      await sendBulkEmails(emailData);
      console.log(`✅ Scheduled email ${scheduleId} completed`);
      await ScheduledEmail.findOneAndUpdate({ scheduleId }, { status: 'completed' });
    } catch (error) {
      console.error(`❌ Scheduled email ${scheduleId} failed:`, error);
      await ScheduledEmail.findOneAndUpdate({ scheduleId }, { status: 'failed' });
    }

    // Clean up
    activeJobs.delete(scheduleId);
    job.stop();
  });

  activeJobs.set(scheduleId, job);
  return scheduleId;
}

/**
 * Cancel a scheduled email
 * @param {string} scheduleId
 */
async function cancelScheduledEmail(scheduleId) {
  const job = activeJobs.get(scheduleId);
  if (job) {
    job.stop();
    activeJobs.delete(scheduleId);
  }
  
  const result = await ScheduledEmail.findOneAndUpdate(
    { scheduleId },
    { status: 'cancelled' },
    { new: true }
  );
  
  return !!result;
}

/**
 * Get all scheduled emails (without the job object)
 */
async function getScheduledEmails() {
  try {
    const scheduled = await ScheduledEmail.find({ status: 'scheduled' })
      .sort({ scheduledTime: 1 })
      .lean();
      
    return scheduled.map(s => ({
      id: s.scheduleId,
      scheduledTime: s.scheduledTime,
      subject: s.subject,
      recipientCount: s.recipientCount,
      status: s.status
    }));
  } catch (err) {
    console.error('Failed to get scheduled emails:', err);
    return [];
  }
}

/**
 * Get email sending logs
 * @param {number} limit - Maximum number of logs to return
 */
async function getEmailLogs(limit = 50) {
  try {
    return await EmailLog.find()
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();
  } catch (err) {
    console.error('Failed to get email logs:', err);
    return [];
  }
}

/**
 * Get failed emails for a batch
 */
function getFailedEmails(batchId) {
  return failedEmails.get(batchId) || null;
}

/**
 * Save log entry to file
 */
// saveLogToFile removed (migrated to DB)

/**
 * Preview email (render template without sending)
 */
function previewEmail(htmlBody, subject, student, variables) {
  return {
    subject: renderTemplate(subject, student, variables),
    body: renderTemplate(htmlBody, student, variables),
  };
}

module.exports = {
  sendBulkEmails,
  retryFailedEmails,
  scheduleEmail,
  cancelScheduledEmail,
  getScheduledEmails,
  getEmailLogs,
  getFailedEmails,
  previewEmail,
  renderTemplate,
};
