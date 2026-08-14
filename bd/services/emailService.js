import nodemailer from 'nodemailer';
import config from '../config/index.js';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  if (!config.email.user || !config.email.pass) {
    console.warn('[Email] SMTP credentials not configured — emails will be logged to console only');
    return null;
  }

  transporter = nodemailer.createTransport({
    host: config.email.host,
    port: config.email.port,
    auth: {
      user: config.email.user,
      pass: config.email.pass,
    },
  });

  return transporter;
}

export async function sendEmail({ to, subject, text, html }) {
  const transport = getTransporter();

  if (!transport) {
    // Dev mode — log the email instead of sending
    console.log('\n[Email — dev mode]');
    console.log('To:', to);
    console.log('Subject:', subject);
    console.log('Text:', text);
    console.log('---\n');
    return;
  }

  await transport.sendMail({
    from: config.email.from,
    to,
    subject,
    text,
    html,
  });
}
