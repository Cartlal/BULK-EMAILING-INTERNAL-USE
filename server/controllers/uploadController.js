/**
 * Upload Controller - Handle file uploads and manual SRN input
 */

const fs = require('fs');
const { parseFile } = require('../services/fileService');
const { processSRNList } = require('../services/srnService');
const { validateFileType, validateFileSize, sanitizeSRNInput } = require('../utils/validators');
const Student = require('../models/Student');

/**
 * POST /api/upload/file
 * Upload and parse a CSV/TXT/XLSX file containing SRNs
 */
async function uploadFile(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Validate file type
    const typeCheck = validateFileType(req.file.originalname);
    if (!typeCheck.valid) {
      // Clean up uploaded file
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: typeCheck.reason });
    }

    // Validate file size
    const sizeCheck = validateFileSize(req.file.size);
    if (!sizeCheck.valid) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: sizeCheck.reason });
    }

    // Parse the file to extract SRNs
    const rawSRNs = await parseFile(req.file.path, req.file.originalname);

    // Process SRNs (validate, deduplicate, generate emails)
    const result = processSRNList(rawSRNs);

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    return res.json({
      success: true,
      message: `Processed ${rawSRNs.length} entries from file`,
      data: {
        students: result.students,
        duplicates: result.duplicates,
        invalid: result.invalid,
        summary: {
          total: rawSRNs.length,
          valid: result.students.length,
          duplicates: result.duplicates.length,
          invalid: result.invalid.length,
        },
      },
    });
  } catch (error) {
    // Clean up file on error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error('Upload error:', error);
    return res.status(500).json({ error: `Failed to process file: ${error.message}` });
  }
}

/**
 * POST /api/upload/manual
 * Process manually entered SRNs
 */
function uploadManual(req, res) {
  try {
    const { srns } = req.body;

    if (!srns || typeof srns !== 'string' || srns.trim().length === 0) {
      return res.status(400).json({ error: 'Please enter at least one SRN' });
    }

    // Sanitize and split input
    const srnList = sanitizeSRNInput(srns);

    if (srnList.length === 0) {
      return res.status(400).json({ error: 'No valid SRNs found in input' });
    }

    // Process SRNs
    const result = processSRNList(srnList);

    return res.json({
      success: true,
      message: `Processed ${srnList.length} manual entries`,
      data: {
        students: result.students,
        duplicates: result.duplicates,
        invalid: result.invalid,
        summary: {
          total: srnList.length,
          valid: result.students.length,
          duplicates: result.duplicates.length,
          invalid: result.invalid.length,
        },
      },
    });
  } catch (error) {
    console.error('Manual input error:', error);
    return res.status(500).json({ error: `Failed to process input: ${error.message}` });
  }
}

/**
 * POST /api/upload/save
 * Save the processed students list to the database
 */
async function saveStudents(req, res) {
  try {
    const { students } = req.body;

    if (!students || !Array.isArray(students) || students.length === 0) {
      return res.status(400).json({ error: 'No students provided to save' });
    }

    // Insert new students, ignore duplicates using unordered bulk operation or ordered:false
    // Mongoose insertMany handles this with ordered: false
    const operations = students.map((s) => ({
      updateOne: {
        filter: { srn: s.srn },
        update: { $set: { srn: s.srn, email: s.email } },
        upsert: true,
      },
    }));

    await Student.bulkWrite(operations);

    return res.json({ success: true, message: `Saved ${students.length} students to database` });
  } catch (error) {
    console.error('Failed to save students:', error);
    return res.status(500).json({ error: 'Failed to save students to database' });
  }
}

/**
 * GET /api/upload/students
 * Fetch all saved students from the database
 */
async function getSavedStudents(req, res) {
  try {
    const students = await Student.find({}, 'srn email -_id').sort({ addedAt: -1 }).lean();
    return res.json({ success: true, students });
  } catch (error) {
    console.error('Failed to fetch students:', error);
    return res.status(500).json({ error: 'Failed to fetch saved students' });
  }
}

module.exports = { uploadFile, uploadManual, saveStudents, getSavedStudents };
