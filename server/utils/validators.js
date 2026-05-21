/**
 * Input Validators - Validation helpers for SRN, files, and email content
 */

const path = require('path');

// Allowed file extensions for upload
const ALLOWED_EXTENSIONS = ['.csv', '.txt', '.xlsx', '.xls'];

// Max file size: 5MB
const MAX_FILE_SIZE = 5 * 1024 * 1024;

/**
 * Validate uploaded file type
 * @param {string} filename - Original filename
 * @returns {{ valid: boolean, reason?: string }}
 */
function validateFileType(filename) {
  const ext = path.extname(filename).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return {
      valid: false,
      reason: `Invalid file type: ${ext}. Allowed: ${ALLOWED_EXTENSIONS.join(', ')}`,
    };
  }
  return { valid: true };
}

/**
 * Validate file size
 * @param {number} size - File size in bytes
 * @returns {{ valid: boolean, reason?: string }}
 */
function validateFileSize(size) {
  if (size > MAX_FILE_SIZE) {
    return {
      valid: false,
      reason: `File too large: ${(size / 1024 / 1024).toFixed(2)}MB. Max: ${MAX_FILE_SIZE / 1024 / 1024}MB`,
    };
  }
  return { valid: true };
}

/**
 * Validate email subject
 * @param {string} subject
 * @returns {{ valid: boolean, reason?: string }}
 */
function validateEmailSubject(subject) {
  if (!subject || subject.trim().length === 0) {
    return { valid: false, reason: 'Email subject is required' };
  }
  if (subject.length > 200) {
    return { valid: false, reason: 'Subject too long (max 200 characters)' };
  }
  return { valid: true };
}

/**
 * Validate email body
 * @param {string} body
 * @returns {{ valid: boolean, reason?: string }}
 */
function validateEmailBody(body) {
  if (!body || body.trim().length === 0) {
    return { valid: false, reason: 'Email body is required' };
  }
  return { valid: true };
}

/**
 * Sanitize SRN input string
 * @param {string} input - Raw SRN input
 * @returns {string[]} Array of cleaned SRN strings
 */
function sanitizeSRNInput(input) {
  if (!input || typeof input !== 'string') return [];

  return input
    .split(/[\n\r,;\t]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

module.exports = {
  validateFileType,
  validateFileSize,
  validateEmailSubject,
  validateEmailBody,
  sanitizeSRNInput,
  ALLOWED_EXTENSIONS,
  MAX_FILE_SIZE,
};
