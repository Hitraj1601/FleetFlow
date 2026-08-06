import nodemailer from 'nodemailer';

let transporter;

if (process.env.SMTP_HOST && process.env.SMTP_USER) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
} else {
  // Console fallback if SMTP is not configured
  transporter = {
    sendMail: async (mailOptions) => {
      console.log('--- [MOCK MAIL SENT] ---');
      console.log(`To: ${mailOptions.to}`);
      console.log(`Subject: ${mailOptions.subject}`);
      console.log(`Body: ${mailOptions.text || mailOptions.html}`);
      console.log('------------------------');
      return { messageId: `mock-${Date.now()}` };
    }
  };
}

export const sendEmail = async ({ to, subject, text, html }) => {
  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || '"FleetFlow Alerts" <no-reply@fleetflow.com>',
      to,
      subject,
      text,
      html
    });
    return info;
  } catch (error) {
    console.error('Email notification failed:', error.message);
    return null;
  }
};
