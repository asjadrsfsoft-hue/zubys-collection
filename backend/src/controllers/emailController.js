const { prisma } = require('../config/db');
const { encryptSecret } = require('../utils/crypto');
const { logAdminActivity } = require('../utils/activityLog');
const {
  getRawSmtpConfig,
  wrapLuxuryTemplate,
  sendAndLogEmail,
  resendEmailById,
  resendAllFailedEmails,
  verifySmtpConnection,
} = require('../services/emailService');

async function getSmtpConfig(_req, res, next) {
  try {
    const cfg = await getRawSmtpConfig();
    res.json({
      smtp: {
        enabled: cfg.enabled,
        host: cfg.host,
        port: cfg.port,
        secure: cfg.secure,
        user: cfg.user,
        hasPassword: cfg.hasPassword,
        fromName: cfg.fromName,
        fromEmail: cfg.fromEmail,
        adminNotifyEmail: cfg.adminNotifyEmail,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function updateSmtpConfig(req, res, next) {
  try {
    const {
      enabled,
      host,
      port,
      secure,
      user,
      pass,
      clearPassword,
      fromName,
      fromEmail,
      adminNotifyEmail,
    } = req.body;

    const updates = [
      ['smtp_enabled', String(Boolean(enabled))],
      ['smtp_host', String(host || '').trim()],
      ['smtp_port', String(parseInt(port || '587', 10) || 587)],
      ['smtp_secure', String(Boolean(secure))],
      ['smtp_user', String(user || '').trim()],
      ['smtp_from_name', String(fromName || "Zuby's Collection").trim()],
      ['smtp_from_email', String(fromEmail || user || '').trim()],
      ['smtp_admin_notify_email', String(adminNotifyEmail || fromEmail || user || '').trim()],
    ];

    if (clearPassword) {
      updates.push(['smtp_pass', '']);
    } else if (pass && String(pass).trim().length > 0) {
      updates.push(['smtp_pass', encryptSecret(String(pass).trim())]);
    }

    await prisma.$transaction(
      updates.map(([key, value]) =>
        prisma.setting.upsert({
          where: { key },
          update: { value, group: 'SMTP' },
          create: { key, value, group: 'SMTP' },
        })
      )
    );

    await logAdminActivity({
      userId: req.user.id,
      action: 'UPDATE_SMTP_CONFIG',
      entityType: 'SMTP',
      details: { host, port, user, fromEmail, enabled: Boolean(enabled), passwordChanged: Boolean(pass) },
      req,
    });

    const cfg = await getRawSmtpConfig();
    res.json({
      message: 'SMTP settings saved securely.',
      smtp: {
        enabled: cfg.enabled,
        host: cfg.host,
        port: cfg.port,
        secure: cfg.secure,
        user: cfg.user,
        hasPassword: cfg.hasPassword,
        fromName: cfg.fromName,
        fromEmail: cfg.fromEmail,
        adminNotifyEmail: cfg.adminNotifyEmail,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function testSmtp(req, res, next) {
  try {
    const testTo = String(req.body.toEmail || req.user.email || '').trim().toLowerCase();
    if (req.body.verifyOnly) {
      const result = await verifySmtpConnection();
      return res.json({ message: `SMTP connection verified (${result.host}:${result.port}).`, result });
    }
    if (!testTo || !testTo.includes('@')) {
      return res.status(400).json({ message: 'Please enter a valid recipient email for the test email.' });
    }

    const htmlBody = wrapLuxuryTemplate({
      title: 'SMTP Configuration Test Successful',
      preheader: "Your Zuby's Collection SMTP server is connected and delivering emails.",
      bodyHtml: `
        <p>Congratulations! Your SMTP mail configuration for <strong>Zuby's Collection</strong> is working properly.</p>
        <p>Transactional emails — including <strong>Forgot Password</strong>, <strong>Order Confirmations</strong>, and <strong>Shipping Updates</strong> — will now be delivered automatically.</p>
        <p style="font-size:12px;color:#737373;">Sent at: ${new Date().toLocaleString('en-PK')}</p>
      `,
    });

    const result = await sendAndLogEmail({
      toEmail: testTo,
      subject: "Test Email — Zuby's Collection SMTP Connected",
      templateType: 'TEST',
      htmlBody,
      textBody: "Your Zuby's Collection SMTP email setup is working properly.",
      relatedEntityType: 'SMTP_TEST',
    });

    if (!result.ok) {
      return res.status(400).json({
        message: `Test email failed: ${result.error}`,
        log: result.log,
      });
    }

    res.json({ message: `Test email sent successfully to ${testTo}!`, log: result.log });
  } catch (err) {
    return res.status(400).json({ message: `SMTP verification failed: ${err.message}` });
  }
}

async function listEmailLogs(req, res, next) {
  try {
    const { status = 'ALL', templateType = 'ALL', q = '', page = '1', limit = '25' } = req.query;
    const where = {};
    if (status && status !== 'ALL') where.status = status;
    if (templateType && templateType !== 'ALL') where.templateType = templateType;
    if (q && String(q).trim()) {
      const term = String(q).trim();
      where.OR = [
        { toEmail: { contains: term } },
        { subject: { contains: term } },
        { errorMessage: { contains: term } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));

    const [total, logs, sentCount, failedCount, pendingCount, allTotal] = await Promise.all([
      prisma.emailLog.count({ where }),
      prisma.emailLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
      }),
      prisma.emailLog.count({ where: { status: 'SENT' } }),
      prisma.emailLog.count({ where: { status: 'FAILED' } }),
      prisma.emailLog.count({ where: { status: 'PENDING' } }),
      prisma.emailLog.count(),
    ]);

    res.json({
      logs,
      stats: { total: allTotal, sent: sentCount, failed: failedCount, pending: pendingCount },
      pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    next(err);
  }
}

async function resendEmail(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const result = await resendEmailById(id);
    await logAdminActivity({
      userId: req.user.id,
      action: 'RESEND_EMAIL',
      entityType: 'EMAIL_LOG',
      entityId: id,
      details: { ok: result.ok, toEmail: result.log?.toEmail },
      req,
    });
    if (!result.ok) {
      return res.status(400).json({ message: `Resend failed: ${result.error}`, log: result.log });
    }
    res.json({ message: `Email resent successfully to ${result.log.toEmail}!`, log: result.log });
  } catch (err) {
    next(err);
  }
}

async function resendFailedBulk(req, res, next) {
  try {
    const summary = await resendAllFailedEmails();
    await logAdminActivity({
      userId: req.user.id,
      action: 'RESEND_ALL_FAILED_EMAILS',
      entityType: 'EMAIL_LOG',
      details: summary,
      req,
    });
    res.json({
      message: `Processed ${summary.totalAttempted} failed email(s): ${summary.sentCount} sent, ${summary.failedCount} still failed.`,
      summary,
    });
  } catch (err) {
    next(err);
  }
}

async function sendCustomEmail(req, res, next) {
  try {
    const toEmail = String(req.body.toEmail || '').trim().toLowerCase();
    const subject = String(req.body.subject || '').trim();
    const message = String(req.body.message || '').trim();
    if (!toEmail.includes('@') || !subject || !message) {
      return res.status(400).json({ message: 'Valid recipient email, subject, and message are required.' });
    }

    const htmlBody = wrapLuxuryTemplate({
      title: subject,
      bodyHtml: `<div style="white-space:pre-line;">${message.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>`,
    });

    const result = await sendAndLogEmail({
      toEmail,
      subject,
      templateType: 'CUSTOM',
      htmlBody,
      textBody: message,
      relatedEntityType: 'ADMIN_COMPOSE',
      relatedEntityId: req.user.id,
    });

    await logAdminActivity({
      userId: req.user.id,
      action: 'SEND_CUSTOM_EMAIL',
      entityType: 'EMAIL_LOG',
      entityId: result.log.id,
      details: { toEmail, subject, status: result.log.status },
      req,
    });

    if (!result.ok) {
      return res.status(400).json({ message: `Logged as FAILED: ${result.error}`, log: result.log });
    }
    res.status(201).json({ message: `Email sent to ${toEmail}.`, log: result.log });
  } catch (err) {
    next(err);
  }
}

async function deleteEmailLog(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    await prisma.emailLog.delete({ where: { id } });
    res.json({ message: 'Email log deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getSmtpConfig,
  updateSmtpConfig,
  testSmtp,
  listEmailLogs,
  resendEmail,
  resendFailedBulk,
  sendCustomEmail,
  deleteEmailLog,
};
