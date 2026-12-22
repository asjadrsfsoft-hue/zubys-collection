#!/usr/bin/env node
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { prisma } = require('../src/config/db');
const { encryptSecret } = require('../src/utils/crypto');
const { verifySmtpConnection, sendAndLogEmail, wrapLuxuryTemplate } = require('../src/services/emailService');

async function run() {
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').replace(/\s+/g, '').trim();
  const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = String(parseInt(process.env.SMTP_PORT || '587', 10) || 587);
  const secure = process.env.SMTP_SECURE === 'true' ? 'true' : 'false';
  const fromName = (process.env.SMTP_FROM_NAME || "Zuby's Collection").trim();
  const fromEmail = (process.env.SMTP_FROM_EMAIL || user).trim();
  const adminEmail = (process.env.SMTP_ADMIN_EMAIL || fromEmail).trim();

  if (!user || !pass) {
    console.error('Error: SMTP_USER and SMTP_PASS environment variables are required.');
    process.exit(1);
  }

  const entries = [
    ['smtp_enabled', 'true'],
    ['smtp_host', host],
    ['smtp_port', port],
    ['smtp_secure', secure],
    ['smtp_user', user],
    ['smtp_pass', encryptSecret(pass)],
    ['smtp_from_name', fromName],
    ['smtp_from_email', fromEmail],
    ['smtp_admin_notify_email', adminEmail],
  ];

  for (const [key, value] of entries) {
    await prisma.setting.upsert({
      where: { key },
      update: { value, group: 'SMTP' },
      create: { key, value, group: 'SMTP' },
    });
  }

  console.log(`Encrypted SMTP settings saved for ${user} (${host}:${port}).`);
  const verified = await verifySmtpConnection();
  console.log('SMTP Handshake Verified:', verified);

  const testTo = (process.env.SMTP_TEST_TO || adminEmail).trim();
  const result = await sendAndLogEmail({
    toEmail: testTo,
    subject: "Zuby's Collection — Live SMTP Active",
    templateType: 'TEST',
    htmlBody: wrapLuxuryTemplate({
      title: 'Live Email Delivery Active',
      preheader: "Zuby's Collection Gmail SMTP is now verified and sending emails.",
      bodyHtml:
        '<p>Your Gmail SMTP configuration for <strong>' +
        fromEmail +
        '</strong> is verified and active.</p><p>Customer Order Confirmations, Shipping Updates, Customer Welcome Emails, Newsletter Alerts, and Forgot Password reset links will now be delivered automatically and logged in <strong>Admin &gt; Email &amp; SMTP</strong>.</p>',
    }),
    textBody: `Zuby's Collection Gmail SMTP (${fromEmail}) is verified and active.`,
    relatedEntityType: 'SMTP_SETUP',
  });

  console.log('Live Test Email Result:', {
    ok: result.ok,
    status: result.log?.status,
    toEmail: result.log?.toEmail,
    messageId: result.log?.providerMessageId,
    error: result.error || null,
  });

  if (!result.ok) process.exit(1);
}

run()
  .catch((err) => {
    console.error('SMTP Configuration Failed:', err.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
