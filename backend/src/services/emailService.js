const nodemailer = require('nodemailer');
const { prisma } = require('../config/db');
const env = require('../config/env');
const { decryptSecret } = require('../utils/crypto');

const SMTP_KEYS = [
  'smtp_enabled',
  'smtp_host',
  'smtp_port',
  'smtp_secure',
  'smtp_user',
  'smtp_pass',
  'smtp_from_name',
  'smtp_from_email',
  'smtp_admin_notify_email',
  'store_name',
  'store_email',
];

async function getRawSmtpConfig() {
  const rows = await prisma.setting.findMany({ where: { key: { in: SMTP_KEYS } } });
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));

  const host = map.smtp_host || process.env.SMTP_HOST || '';
  const port = parseInt(map.smtp_port || process.env.SMTP_PORT || '587', 10) || 587;
  const secure = map.smtp_secure !== undefined ? map.smtp_secure === 'true' : port === 465;
  const user = map.smtp_user || process.env.SMTP_USER || map.store_email || 'collectionzubys@gmail.com';
  const pass = map.smtp_pass ? decryptSecret(map.smtp_pass) : (process.env.SMTP_PASS || '');
  const fromName = map.smtp_from_name || map.store_name || "Zuby's Collection";
  const fromEmail = map.smtp_from_email || user || 'collectionzubys@gmail.com';
  const adminNotifyEmail = map.smtp_admin_notify_email || map.store_email || fromEmail;
  const enabled = map.smtp_enabled === 'true';

  return {
    enabled,
    host,
    port,
    secure,
    user,
    pass,
    hasPassword: Boolean(pass),
    fromName,
    fromEmail,
    adminNotifyEmail,
  };
}

function buildTransporter(cfg) {
  if (!cfg.host || !cfg.user || !cfg.pass) {
    throw new Error('SMTP is incomplete: configure SMTP Host, Email/Username, and App Password in Admin > Email & SMTP.');
  }
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    family: 4,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
  });
}

function wrapLuxuryTemplate({ title, preheader = '', bodyHtml, ctaText = null, ctaUrl = null }) {
  const frontendUrl = env.FRONTEND_URL || 'http://localhost:5173';
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)/i.test(frontendUrl);
  const showCta = ctaText && ctaUrl && (!isLocal || String(ctaUrl).includes('reset-password'));
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background-color:#F7F5F0;font-family:'Segoe UI',Helvetica,Arial,sans-serif;color:#252525;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F7F5F0;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#FFFFFF;border:1px solid #EAE8E4;">
          <tr>
            <td style="background:#981B32;padding:24px 28px;text-align:center;">
              <div style="font-family:Georgia,serif;font-size:24px;font-weight:700;letter-spacing:3px;color:#FFFFFF;">ZUBY'S COLLECTION</div>
              <div style="font-size:10px;letter-spacing:2.5px;text-transform:uppercase;color:#FCE4E9;margin-top:4px;">LADIES &amp; GENTS ALL BRANDS</div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 28px;">
              <h1 style="margin:0 0 16px;font-family:Georgia,serif;font-size:24px;color:#202020;font-weight:600;">${title}</h1>
              <div style="font-size:14px;line-height:1.7;color:#444444;">
                ${bodyHtml}
              </div>
              ${
                showCta
                  ? `<div style="margin-top:28px;text-align:center;">
                      <a href="${ctaUrl}" style="display:inline-block;background:#981B32;color:#FFFFFF;text-decoration:none;font-size:12px;font-weight:700;letter-spacing:1.8px;text-transform:uppercase;padding:14px 28px;">${ctaText}</a>
                    </div>`
                  : ''
              }
            </td>
          </tr>
          <tr>
            <td style="background:#202020;padding:20px 28px;text-align:center;color:#A3A3A3;font-size:11px;line-height:1.6;">
              <div>&copy; ${new Date().getFullYear()} Zuby's Collection. All Rights Reserved.</div>
              ${
                !isLocal
                  ? `<div style="margin-top:4px;">
                      <a href="${frontendUrl}" style="color:#E5E5E5;text-decoration:none;">Visit Storefront</a>
                      &nbsp;&middot;&nbsp;
                      <a href="${frontendUrl}/track-order" style="color:#E5E5E5;text-decoration:none;">Track Order</a>
                    </div>`
                  : `<div style="margin-top:4px;color:#D4D4D4;">Zuby's Collection Client Care &middot; Pakistan</div>`
              }
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Sends an email via live SQLite SMTP config and ALWAYS records the delivery outcome in `email_logs`.
 * Never throws uncaught exceptions for background transactional triggers unless `throwOnError` is true.
 */
async function sendAndLogEmail({
  toEmail,
  replyTo = null,
  subject,
  templateType = 'CUSTOM',
  htmlBody,
  textBody = '',
  relatedEntityType = null,
  relatedEntityId = null,
  existingLogId = null,
}) {
  const cfg = await getRawSmtpConfig();
  const fromHeader = `"${cfg.fromName}" <${cfg.fromEmail}>`;

  let logRecord;
  if (existingLogId) {
    logRecord = await prisma.emailLog.update({
      where: { id: existingLogId },
      data: {
        fromEmail: cfg.fromEmail,
        attempts: { increment: 1 },
        lastAttemptAt: new Date(),
        status: 'PENDING',
      },
    });
  } else {
    logRecord = await prisma.emailLog.create({
      data: {
        toEmail,
        fromEmail: cfg.fromEmail,
        subject,
        templateType,
        htmlBody,
        textBody: textBody || null,
        status: 'PENDING',
        attempts: 1,
        relatedEntityType,
        relatedEntityId: relatedEntityId != null ? String(relatedEntityId) : null,
      },
    });
  }

  try {
    if (!cfg.enabled) {
      throw new Error('SMTP delivery is disabled in Admin > Email & SMTP. Enable SMTP and click Resend.');
    }
    const transporter = buildTransporter(cfg);
    const info = await transporter.sendMail({
      from: fromHeader,
      to: toEmail,
      ...(replyTo ? { replyTo } : {}),
      subject,
      html: htmlBody,
      text: textBody || subject,
    });

    const updated = await prisma.emailLog.update({
      where: { id: logRecord.id },
      data: {
        status: 'SENT',
        providerMessageId: info.messageId || null,
        errorMessage: null,
        sentAt: new Date(),
        lastAttemptAt: new Date(),
      },
    });
    return { ok: true, log: updated };
  } catch (err) {
    const errMsg = err?.message || 'Unknown SMTP delivery error';
    const updated = await prisma.emailLog.update({
      where: { id: logRecord.id },
      data: {
        status: 'FAILED',
        errorMessage: errMsg,
        lastAttemptAt: new Date(),
      },
    });
    return { ok: false, error: errMsg, log: updated };
  }
}

async function resendEmailById(id) {
  const existing = await prisma.emailLog.findUnique({ where: { id } });
  if (!existing) throw Object.assign(new Error('Email log record not found.'), { status: 404 });
  return sendAndLogEmail({
    toEmail: existing.toEmail,
    subject: existing.subject,
    templateType: existing.templateType,
    htmlBody: existing.htmlBody,
    textBody: existing.textBody || '',
    relatedEntityType: existing.relatedEntityType,
    relatedEntityId: existing.relatedEntityId,
    existingLogId: existing.id,
  });
}

async function resendAllFailedEmails() {
  const failed = await prisma.emailLog.findMany({
    where: { status: 'FAILED' },
    orderBy: { createdAt: 'asc' },
    take: 50,
  });
  let sentCount = 0;
  let failedCount = 0;
  for (const row of failed) {
    const res = await resendEmailById(row.id);
    if (res.ok) sentCount += 1;
    else failedCount += 1;
  }
  return { totalAttempted: failed.length, sentCount, failedCount };
}

async function verifySmtpConnection() {
  const cfg = await getRawSmtpConfig();
  const transporter = buildTransporter(cfg);
  await transporter.verify();
  return { verified: true, host: cfg.host, port: cfg.port, user: cfg.user };
}

// ==================== BRANDED TRANSACTIONAL HELPERS ====================

async function sendPasswordResetEmail(user, resetUrl) {
  const htmlBody = wrapLuxuryTemplate({
    title: 'Reset Your Password',
    preheader: "Use this secure link to reset your Zuby's Collection password.",
    bodyHtml: `
      <p>Dear ${user.fullName},</p>
      <p>We received a request to reset the password for your <strong>Zuby's Collection</strong> account (<strong>${user.email}</strong>).</p>
      <p>Click the button below to choose a new password. This link is valid for <strong>1 hour</strong> and can only be used once.</p>
      <p style="font-size:12px;color:#737373;word-break:break-all;">If the button does not work, copy and paste this link:<br/>${resetUrl}</p>
      <p>If you did not request a password reset, you can safely ignore this email.</p>
    `,
    ctaText: 'Reset Password',
    ctaUrl: resetUrl,
  });

  return sendAndLogEmail({
    toEmail: user.email,
    subject: "Reset Your Password — Zuby's Collection",
    templateType: 'PASSWORD_RESET',
    htmlBody,
    textBody: `Dear ${user.fullName}, reset your Zuby's Collection password here (valid 1 hour): ${resetUrl}`,
    relatedEntityType: 'USER',
    relatedEntityId: user.id,
  });
}

async function sendWelcomeEmail(user) {
  const frontendUrl = env.FRONTEND_URL || 'http://localhost:5173';
  const htmlBody = wrapLuxuryTemplate({
    title: "Welcome to Zuby's Collection",
    preheader: 'Your account is ready — explore luxury Pakistani fashion.',
    bodyHtml: `
      <p>Dear ${user.fullName},</p>
      <p>Thank you for creating your account with <strong>Zuby's Collection</strong>.</p>
      <p>You can now track orders in real time, save delivery addresses across Pakistan, and curate your personal wishlist.</p>
    `,
    ctaText: 'Explore Collection',
    ctaUrl: `${frontendUrl}/shop`,
  });

  return sendAndLogEmail({
    toEmail: user.email,
    subject: "Welcome to Zuby's Collection",
    templateType: 'WELCOME',
    htmlBody,
    textBody: `Welcome to Zuby's Collection, ${user.fullName}! Shop now at ${frontendUrl}/shop`,
    relatedEntityType: 'USER',
    relatedEntityId: user.id,
  });
}

async function sendOrderConfirmationEmails(order) {
  const frontendUrl = env.FRONTEND_URL || 'http://localhost:5173';
  const trackUrl = `${frontendUrl}/track-order?order=${encodeURIComponent(order.orderNumber)}&email=${encodeURIComponent(order.customerEmail)}`;
  const itemsRows = (order.items || [])
    .map(
      (i) => `
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #EAE8E4;">${i.productName}${i.size ? ` (${i.size})` : ''} &times; ${i.quantity}</td>
        <td align="right" style="padding:8px 0;border-bottom:1px solid #EAE8E4;font-weight:600;">PKR ${Math.round(i.lineTotal).toLocaleString()}</td>
      </tr>`
    )
    .join('');

  const customerHtml = wrapLuxuryTemplate({
    title: `Order Confirmed — ${order.orderNumber}`,
    preheader: `Thank you for your order (${order.orderNumber}).`,
    bodyHtml: `
      <p>Dear ${order.customerName},</p>
      <p>Thank you for shopping with <strong>Zuby's Collection</strong>. We have received your order <strong>${order.orderNumber}</strong>.</p>
      <table width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;font-size:13px;">
        ${itemsRows}
        <tr><td style="padding-top:10px;color:#666;">Subtotal</td><td align="right" style="padding-top:10px;">PKR ${Math.round(order.subtotal).toLocaleString()}</td></tr>
        ${order.discountAmount > 0 ? `<tr><td style="color:#047857;">Discount</td><td align="right" style="color:#047857;">- PKR ${Math.round(order.discountAmount).toLocaleString()}</td></tr>` : ''}
        <tr><td style="color:#666;">Shipping</td><td align="right">${order.shippingCost === 0 ? 'FREE' : `PKR ${Math.round(order.shippingCost).toLocaleString()}`}</td></tr>
        <tr><td style="padding-top:10px;font-weight:700;font-size:15px;border-top:1px solid #202020;">Grand Total</td><td align="right" style="padding-top:10px;font-weight:700;font-size:15px;color:#981B32;border-top:1px solid #202020;">PKR ${Math.round(order.grandTotal).toLocaleString()}</td></tr>
      </table>
      <p style="font-size:13px;"><strong>Delivery Address:</strong> ${order.shippingAddress}, ${order.city}, ${order.province}<br/>
      <strong>Payment Method:</strong> ${order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Bank Transfer'} (${order.paymentStatus})</p>
    `,
    ctaText: 'Track Your Order',
    ctaUrl: trackUrl,
  });

  await sendAndLogEmail({
    toEmail: order.customerEmail,
    subject: `Order Confirmed: ${order.orderNumber} — Zuby's Collection`,
    templateType: 'ORDER_CONFIRMATION',
    htmlBody: customerHtml,
    textBody: `Order ${order.orderNumber} confirmed! Total: PKR ${Math.round(order.grandTotal).toLocaleString()}. Track at ${trackUrl}`,
    relatedEntityType: 'ORDER',
    relatedEntityId: order.id,
  });

  // Admin alert
  const cfg = await getRawSmtpConfig();
  if (cfg.adminNotifyEmail) {
    const adminHtml = wrapLuxuryTemplate({
      title: `New Order Received — ${order.orderNumber}`,
      bodyHtml: `
        <p>A new order has been placed on Zuby's Collection.</p>
        <p><strong>Order #:</strong> ${order.orderNumber}<br/>
        <strong>Customer:</strong> ${order.customerName} (${order.customerPhone})<br/>
        <strong>City:</strong> ${order.city}, ${order.province}<br/>
        <strong>Total:</strong> PKR ${Math.round(order.grandTotal).toLocaleString()} (${order.paymentMethod})</p>
      `,
      ctaText: 'Open Admin Orders',
      ctaUrl: `${frontendUrl}/admin/orders`,
    });
    await sendAndLogEmail({
      toEmail: cfg.adminNotifyEmail,
      subject: `New Order ${order.orderNumber} — PKR ${Math.round(order.grandTotal).toLocaleString()}`,
      templateType: 'ADMIN_NEW_ORDER',
      htmlBody: adminHtml,
      relatedEntityType: 'ORDER',
      relatedEntityId: order.id,
    });
  }
}

async function sendOrderStatusEmail(order, note = '') {
  const frontendUrl = env.FRONTEND_URL || 'http://localhost:5173';
  const trackUrl = `${frontendUrl}/track-order?order=${encodeURIComponent(order.orderNumber)}&email=${encodeURIComponent(order.customerEmail)}`;
  const htmlBody = wrapLuxuryTemplate({
    title: `Order Update: ${order.status}`,
    preheader: `Your order ${order.orderNumber} is now ${order.status}.`,
    bodyHtml: `
      <p>Dear ${order.customerName},</p>
      <p>Your order <strong>${order.orderNumber}</strong> status has been updated to <strong style="color:#981B32;">${order.status}</strong>.</p>
      ${note ? `<p><strong>Update Note:</strong> ${note}</p>` : ''}
      ${order.trackingNumber ? `<p><strong>Tracking Number:</strong> ${order.trackingNumber}${order.courierName ? ` (${order.courierName})` : ''}</p>` : ''}
    `,
    ctaText: 'Track Shipment',
    ctaUrl: trackUrl,
  });

  return sendAndLogEmail({
    toEmail: order.customerEmail,
    subject: `Order ${order.orderNumber} is now ${order.status} — Zuby's Collection`,
    templateType: 'ORDER_STATUS',
    htmlBody,
    relatedEntityType: 'ORDER',
    relatedEntityId: order.id,
  });
}

async function sendNewsletterWelcomeEmail(email) {
  const frontendUrl = env.FRONTEND_URL || 'http://localhost:5173';
  const htmlBody = wrapLuxuryTemplate({
    title: "You're on the List!",
    preheader: "Exclusive Pakistani fashion drops & sale alerts from Zuby's Collection.",
    bodyHtml: `
      <p>Thank you for subscribing to <strong>Zuby's Collection</strong>.</p>
      <p>You'll be first to hear about seasonal lawn drops, festive formals, tailored menswear, and private up-to-70%-off promotions.</p>
    `,
    ctaText: 'Shop The Sale',
    ctaUrl: `${frontendUrl}/sale`,
  });

  return sendAndLogEmail({
    toEmail: email,
    subject: "Welcome to Zuby's Collection Insider List",
    templateType: 'NEWSLETTER',
    htmlBody,
    relatedEntityType: 'NEWSLETTER',
  });
}

async function sendContactNotificationEmail({ name, email, phone, subject, message }) {
  const cfg = await getRawSmtpConfig();
  const safeMsg = String(message || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const frontendUrl = env.FRONTEND_URL || 'http://localhost:5173';

  // 1. Send confirmation email directly to the CLIENT who contacted us
  if (email && email.includes('@')) {
    const clientHtml = wrapLuxuryTemplate({
      title: 'We Received Your Message',
      preheader: `Thank you for contacting Zuby's Collection regarding "${subject}".`,
      bodyHtml: `
        <p>Dear ${name},</p>
        <p>Thank you for reaching out to <strong>Zuby's Collection</strong>. We have received your inquiry and our client care team will respond shortly.</p>
        <p><strong>Subject:</strong> ${subject}</p>
        <div style="background:#F7F5F0;padding:16px;border-left:3px solid #981B32;white-space:pre-line;font-size:13px;">${safeMsg}</div>
        <p style="margin-top:16px;font-size:13px;color:#666;">If you have additional details to share, simply reply directly to this email.</p>
      `,
      ctaText: 'Explore Collection',
      ctaUrl: `${frontendUrl}/shop`,
    });

    await sendAndLogEmail({
      toEmail: email,
      subject: `We Received Your Inquiry: ${subject} — Zuby's Collection`,
      templateType: 'CONTACT_REPLY',
      htmlBody: clientHtml,
      textBody: `Dear ${name}, thank you for contacting Zuby's Collection regarding "${subject}". Our team will respond shortly.`,
      relatedEntityType: 'CONTACT',
    });
  }

  // 2. Send notification to Store Admin with Reply-To set to the client's email
  if (cfg.adminNotifyEmail) {
    const adminHtml = wrapLuxuryTemplate({
      title: `New Contact Inquiry: ${subject}`,
      bodyHtml: `
        <p><strong>From:</strong> ${name} (${email})<br/>
        <strong>Phone:</strong> ${phone || 'Not provided'}<br/>
        <strong>Subject:</strong> ${subject}</p>
        <div style="background:#F7F5F0;padding:16px;border-left:3px solid #981B32;white-space:pre-line;">${safeMsg}</div>
      `,
    });

    await sendAndLogEmail({
      toEmail: cfg.adminNotifyEmail,
      replyTo: email,
      subject: `[Contact Form] ${subject} — ${name}`,
      templateType: 'CONTACT',
      htmlBody: adminHtml,
      relatedEntityType: 'CONTACT',
    });
  }
}

module.exports = {
  getRawSmtpConfig,
  wrapLuxuryTemplate,
  sendAndLogEmail,
  resendEmailById,
  resendAllFailedEmails,
  verifySmtpConnection,
  sendPasswordResetEmail,
  sendWelcomeEmail,
  sendOrderConfirmationEmails,
  sendOrderStatusEmail,
  sendNewsletterWelcomeEmail,
  sendContactNotificationEmail,
};
