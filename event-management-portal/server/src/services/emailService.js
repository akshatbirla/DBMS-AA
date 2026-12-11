const nodemailer = require('nodemailer');
const { APP_NAME } = require('../config/app');

const isEmailConfigured = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const createTransporter = () => {
  if (!isEmailConfigured()) return null;

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: parseInt(process.env.SMTP_PORT, 10) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const sendEmail = async ({ to, subject, html, text }) => {
  const transporter = createTransporter();
  if (!transporter) {
    console.info(`[Email] SMTP not configured. Skipping email to ${to}: "${subject}"`);
    return { sent: false, reason: 'SMTP_NOT_CONFIGURED' };
  }

  const from = process.env.EMAIL_FROM || `${APP_NAME} <${process.env.SMTP_USER}>`;
  await transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
  });

  return { sent: true };
};

const sendPasswordResetEmail = async ({ to, fullName, resetUrl }) => {
  return sendEmail({
    to,
    subject: `${APP_NAME} — Password Reset Request`,
    text: `Hi ${fullName || 'there'},\n\nReset your ${APP_NAME} password using this link (valid for 1 hour):\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0F172A;">
        <h2 style="color: #4F46E5; margin-bottom: 12px;">${APP_NAME} Password Reset</h2>
        <p>Hi ${fullName || 'there'},</p>
        <p>We received a request to reset your password. Click the button below to set a new password (valid for 1 hour):</p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="background-color: #4F46E5; color: #FFFFFF; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 600;">Reset Password</a>
        </p>
        <p style="font-size: 12px; color: #64748B;">If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });
};

const sendRegistrationConfirmationEmail = async ({ to, fullName, eventTitle, eventDate, venue }) => {
  return sendEmail({
    to,
    subject: `${APP_NAME} — Registration Confirmed: ${eventTitle}`,
    text: `Hi ${fullName},\n\nYour registration for "${eventTitle}" on ${eventDate} at ${venue} is confirmed.\n\nSee you there!\n${APP_NAME}`,
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0F172A;">
        <h2 style="color: #4F46E5; margin-bottom: 12px;">Registration Confirmed</h2>
        <p>Hi ${fullName},</p>
        <p>Your seat has been reserved for <strong>${eventTitle}</strong>.</p>
        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 14px; margin: 16px 0;">
          <p style="margin: 4px 0;"><strong>Date:</strong> ${eventDate}</p>
          <p style="margin: 4px 0;"><strong>Venue:</strong> ${venue}</p>
        </div>
        <p style="font-size: 12px; color: #64748B;">— ${APP_NAME}</p>
      </div>
    `,
  });
};

const sendCancellationEmail = async ({ to, fullName, eventTitle }) => {
  return sendEmail({
    to,
    subject: `${APP_NAME} — Registration Cancelled: ${eventTitle}`,
    text: `Hi ${fullName},\n\nYour registration for "${eventTitle}" has been cancelled and your seat has been released.\n\n— ${APP_NAME}`,
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0F172A;">
        <h2 style="color: #0F172A; margin-bottom: 12px;">Registration Cancelled</h2>
        <p>Hi ${fullName},</p>
        <p>Your registration for <strong>${eventTitle}</strong> has been cancelled and your seat has been released.</p>
        <p style="font-size: 12px; color: #64748B;">— ${APP_NAME}</p>
      </div>
    `,
  });
};

module.exports = {
  isEmailConfigured,
  sendEmail,
  sendPasswordResetEmail,
  sendRegistrationConfirmationEmail,
  sendCancellationEmail,
};
