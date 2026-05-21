const nodemailer = require('nodemailer');

/**
 * Create and configure the Nodemailer SMTP transporter
 * Supports Gmail and Outlook SMTP services
 */
function createTransporter() {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    tls: {
      rejectUnauthorized: false,
    },
    // Connection pool for bulk sending
    pool: true,
    maxConnections: 5,
    maxMessages: 100,
    rateDelta: 1000,
    rateLimit: 10, // 10 messages per second max
  });

  return transporter;
}

/**
 * Verify SMTP connection is working
 */
async function verifyConnection(transporter) {
  try {
    await transporter.verify();
    console.log('✅ SMTP connection verified successfully');
    return true;
  } catch (error) {
    console.error('❌ SMTP connection failed:', error.message);
    console.error('   Please check your SMTP credentials in .env file');
    return false;
  }
}

module.exports = { createTransporter, verifyConnection };
