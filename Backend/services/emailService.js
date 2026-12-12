const { createTransporter } = require('../config/mail');

const sendEmail = async ({ to, subject, text }) => {
  if (process.env.EMAIL_ENABLED !== 'true') return { sent: false, reason: 'EMAIL_ENABLED=false' };

  try {
    const transporter = createTransporter();
    if (!transporter) return { sent: false, reason: 'Email transporter unavailable' };
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'IT Helpdesk',
      to,
      subject,
      text
    });
    return { sent: true, messageId: info.messageId };
  } catch (error) {
    console.error(`Email delivery failed: ${error.message}`);
    return { sent: false, reason: 'Delivery failed' };
  }
};

module.exports = { sendEmail };
