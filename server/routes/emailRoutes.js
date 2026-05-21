/**
 * Email Routes - Email sending, preview, retry, scheduling, and logs
 */

const express = require('express');
const router = express.Router();
const {
  sendEmails,
  preview,
  retry,
  logs,
  schedule,
  getScheduled,
  cancelSchedule,
  downloadList,
  getFailed,
} = require('../controllers/emailController');
const { requireAuth } = require('../middleware/auth');

// Apply auth to all email routes
router.use(requireAuth);

router.post('/send', sendEmails);
router.post('/preview', preview);
router.post('/retry', retry);
router.get('/logs', logs);
router.post('/schedule', schedule);
router.get('/scheduled', getScheduled);
router.delete('/schedule/:id', cancelSchedule);
router.get('/download-list', downloadList);
router.get('/failed/:batchId', getFailed);

module.exports = router;
