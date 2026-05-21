/**
 * File Service - Parse uploaded files to extract SRNs
 * Supports CSV, TXT, and XLSX formats
 */

const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const XLSX = require('xlsx');

/**
 * Parse a CSV file and extract SRNs
 * Looks for SRN in the first column or a column named 'SRN'
 * @param {string} filePath - Path to the CSV file
 * @returns {Promise<string[]>} Array of SRN strings
 */
function parseCSV(filePath) {
  return new Promise((resolve, reject) => {
    const srns = [];
    let headerDetected = false;
    let srnColumnIndex = 0;
    let srnColumnName = null;

    fs.createReadStream(filePath)
      .pipe(csv())
      .on('headers', (headers) => {
        headerDetected = true;
        // Find the SRN column (case-insensitive)
        const srnHeader = headers.find(
          (h) =>
            h.toLowerCase().includes('srn') ||
            h.toLowerCase().includes('registration') ||
            h.toLowerCase().includes('roll') ||
            h.toLowerCase().includes('usn')
        );
        if (srnHeader) {
          srnColumnName = srnHeader;
        } else {
          // Default to first column
          srnColumnName = headers[0];
        }
      })
      .on('data', (row) => {
        const value = srnColumnName ? row[srnColumnName] : Object.values(row)[0];
        if (value && value.trim()) {
          srns.push(value.trim());
        }
      })
      .on('end', () => resolve(srns))
      .on('error', (err) => reject(err));
  });
}

/**
 * Parse a TXT file and extract SRNs
 * Supports newline, comma, semicolon, tab, and space separated values
 * @param {string} filePath - Path to the TXT file
 * @returns {Promise<string[]>} Array of SRN strings
 */
async function parseTXT(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  // Split by various delimiters
  const srns = content
    .split(/[\n\r,;\t]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  return srns;
}

/**
 * Parse an XLSX file and extract SRNs
 * Looks for SRN in the first column or a column named 'SRN'
 * @param {string} filePath - Path to the XLSX file
 * @returns {Promise<string[]>} Array of SRN strings
 */
async function parseXLSX(filePath) {
  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });

  if (data.length === 0) return [];

  const srns = [];
  const headers = data[0];

  // Find SRN column index
  let srnCol = 0;
  if (Array.isArray(headers)) {
    const idx = headers.findIndex(
      (h) =>
        typeof h === 'string' &&
        (h.toLowerCase().includes('srn') ||
          h.toLowerCase().includes('registration') ||
          h.toLowerCase().includes('roll') ||
          h.toLowerCase().includes('usn'))
    );
    if (idx !== -1) srnCol = idx;
  }

  // Check if first row is a header or data
  const firstValue = String(headers[srnCol] || '').trim();
  const isHeader =
    firstValue.toLowerCase().includes('srn') ||
    firstValue.toLowerCase().includes('registration') ||
    firstValue.toLowerCase().includes('roll') ||
    firstValue.toLowerCase().includes('name') ||
    firstValue.toLowerCase().includes('usn');

  const startRow = isHeader ? 1 : 0;

  for (let i = startRow; i < data.length; i++) {
    const value = data[i][srnCol];
    if (value !== undefined && value !== null) {
      const strValue = String(value).trim();
      if (strValue.length > 0) {
        srns.push(strValue);
      }
    }
  }

  return srns;
}

/**
 * Parse any supported file type
 * @param {string} filePath - Path to the file
 * @param {string} originalName - Original filename (to detect extension)
 * @returns {Promise<string[]>} Array of SRN strings
 */
async function parseFile(filePath, originalName) {
  const ext = path.extname(originalName).toLowerCase();

  switch (ext) {
    case '.csv':
      return parseCSV(filePath);
    case '.txt':
      return parseTXT(filePath);
    case '.xlsx':
    case '.xls':
      return parseXLSX(filePath);
    default:
      throw new Error(`Unsupported file format: ${ext}. Use CSV, TXT, or XLSX.`);
  }
}

module.exports = { parseCSV, parseTXT, parseXLSX, parseFile };
