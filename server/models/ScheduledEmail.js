const mongoose = require('mongoose');

const ScheduledEmailSchema = new mongoose.Schema({
  scheduleId: {
    type: String,
    required: true,
    unique: true,
  },
  scheduledTime: {
    type: Date,
    required: true,
  },
  subject: {
    type: String,
    required: true,
  },
  recipientCount: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    enum: ['scheduled', 'completed', 'failed', 'cancelled'],
    default: 'scheduled',
  },
  emailData: {
    type: mongoose.Schema.Types.Mixed, // Stores the payload for sendBulkEmails
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('ScheduledEmail', ScheduledEmailSchema);
