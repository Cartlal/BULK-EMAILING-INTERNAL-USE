/**
 * SRN Service - Student Registration Number processing
 * Handles validation, email generation, and deduplication
 */

// SRN format: 2 digits + 2 letters + 2 digits + 3 letters + 3 digits
// Example: 02FE25BCS044
const SRN_REGEX = /^[0-9]{2}[A-Za-z]{2}[0-9]{2}[A-Za-z]{2,4}[0-9]{3,4}$/;

/**
 * Validate a single SRN against the expected format
 * @param {string} srn - Student Registration Number
 * @returns {{ valid: boolean, reason?: string }}
 */
function validateSRN(srn) {
  if (!srn || typeof srn !== 'string') {
    return { valid: false, reason: 'Empty or invalid SRN' };
  }

  const trimmed = srn.trim();

  if (trimmed.length === 0) {
    return { valid: false, reason: 'Empty SRN' };
  }

  if (trimmed.length < 10 || trimmed.length > 14) {
    return { valid: false, reason: `Invalid length: ${trimmed.length} characters` };
  }

  if (!SRN_REGEX.test(trimmed)) {
    return { valid: false, reason: 'Does not match SRN format (e.g., 02FE25BCS044)' };
  }

  return { valid: true };
}

/**
 * Generate student email from SRN
 * Rule: Convert to lowercase + append @kletech.ac.in
 * @param {string} srn - Student Registration Number
 * @returns {string} Generated email address
 */
function generateEmail(srn) {
  return `${srn.trim().toLowerCase()}@kletech.ac.in`;
}

/**
 * Process a list of SRNs: validate, deduplicate, generate emails
 * @param {string[]} srnList - Array of SRN strings
 * @returns {{ students: Array, duplicates: string[], invalid: Array }}
 */
function processSRNList(srnList) {
  const seen = new Set();
  const students = [];
  const duplicates = [];
  const invalid = [];

  for (const rawSrn of srnList) {
    const srn = rawSrn.trim();

    if (!srn) continue; // Skip empty lines

    const validation = validateSRN(srn);

    if (!validation.valid) {
      invalid.push({ srn, reason: validation.reason });
      continue;
    }

    const normalizedSrn = srn.toUpperCase();

    if (seen.has(normalizedSrn)) {
      duplicates.push(srn);
      continue;
    }

    seen.add(normalizedSrn);
    students.push({
      srn: normalizedSrn,
      email: generateEmail(srn),
    });
  }

  return { students, duplicates, invalid };
}

module.exports = { validateSRN, generateEmail, processSRNList };
