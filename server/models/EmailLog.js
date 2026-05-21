const mongoose = require('mongoose');

const EmailLogSchema = new mongoose.Schema({
  batchId: {
    type: String,
    required: true,
    unique: true,
  },
  subject: {
    type: String,
    required: true,
  },
  total: {
    type: Number,
    required: true,
  },
  sent: {
    type: Number,
    required: true,
  },
  failed: {
    type: Number,
    required: true,
  },
  errors: [
    {
      srn: String,
      email: String,
      error: String,
    },
  ],
  startTime: {
    type: Date,
  },
  endTime: {
    type: Date,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('EmailLog', EmailLogSchema);
