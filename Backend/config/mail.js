const nodemailer = require('nodemailer');

const createTransporter = () => {
  if (process.env.EMAIL_ENABLED !== 'true') return null;

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
};

module.exports = { createTransporter };
