/**
 * Miscellaneous helper utilities
 */

/**
 * Format a date for display
 * @param {string|Date} date
 * @returns {string}
 */
function formatDate(date) {
  return new Date(date).toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Generate a CSV string from student data
 * @param {Array} students - Array of { srn, email }
 * @returns {string} CSV content
 */
function generateCSV(students) {
  const header = 'SRN,Email';
  const rows = students.map((s) => `${s.srn},${s.email}`);
  return [header, ...rows].join('\n');
}

/**
 * Sleep utility for async delays
 * @param {number} ms - Milliseconds
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Truncate string with ellipsis
 * @param {string} str
 * @param {number} maxLen
 */
function truncate(str, maxLen = 50) {
  if (str.length <= maxLen) return str;
  return str.substring(0, maxLen) + '...';
}

module.exports = { formatDate, generateCSV, sleep, truncate };
