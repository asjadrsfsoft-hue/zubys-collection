const { prisma } = require('../config/db');
const { encryptSecret } = require('../utils/crypto');
const { logAdminActivity } = require('../utils/activityLog');
const {
  normalizeWhatsAppPhone,
  getRawWhatsAppConfig,
  sendAndLogWhatsApp,
  resendWhatsAppById,
  resendAllFailedWhatsApp,
} = require('../services/whatsappService');

function formatPublicSafeConfig(cfg) {
  return {
    enabled: cfg.enabled,
    chatEnabled: cfg.chatEnabled,
    companyNumber: cfg.companyNumber,
    defaultGreeting: cfg.defaultGreeting,
    provider: cfg.provider,
    metaPhoneId: cfg.metaPhoneId,
    hasMetaToken: cfg.hasMetaToken,
    metaVersion: cfg.metaVersion,
    twilioSid: cfg.twilioSid,
    hasTwilioToken: cfg.hasTwilioToken,
    twilioFrom: cfg.twilioFrom,
    webhookUrl: cfg.webhookUrl,
    hasWebhookToken: cfg.hasWebhookToken,
  };
}

async function getWhatsAppConfig(_req, res, next) {
  try {
    const cfg = await getRawWhatsAppConfig();
    res.json({ whatsapp: formatPublicSafeConfig(cfg) });
  } catch (err) {
    next(err);
  }
}

async function updateWhatsAppConfig(req, res, next) {
  try {
    const b = req.body;
    const normalizedCompany = normalizeWhatsAppPhone(b.companyNumber || '');

    const updates = [
      ['whatsapp_enabled', String(Boolean(b.enabled))],
      ['whatsapp_chat_enabled', String(b.chatEnabled !== false)],
      ['whatsapp_company_number', normalizedCompany],
      ['whatsapp_default_greeting', String(b.defaultGreeting || '').trim()],
      ['whatsapp_provider', ['META_CLOUD', 'TWILIO', 'WEBHOOK'].includes(b.provider) ? b.provider : 'META_CLOUD'],
      ['whatsapp_meta_phone_id', String(b.metaPhoneId || '').trim()],
      ['whatsapp_meta_version', String(b.metaVersion || 'v21.0').trim()],
      ['whatsapp_twilio_sid', String(b.twilioSid || '').trim()],
      ['whatsapp_twilio_from', String(b.twilioFrom || '').trim()],
      ['whatsapp_webhook_url', String(b.webhookUrl || '').trim()],
    ];

    if (normalizedCompany) {
      updates.push(['store_whatsapp', `+${normalizedCompany}`]);
    }
    if (b.metaToken && String(b.metaToken).trim()) {
      updates.push(['whatsapp_meta_token', encryptSecret(String(b.metaToken).trim())]);
    }
    if (b.twilioToken && String(b.twilioToken).trim()) {
      updates.push(['whatsapp_twilio_token', encryptSecret(String(b.twilioToken).trim())]);
    }
    if (b.webhookToken && String(b.webhookToken).trim()) {
      updates.push(['whatsapp_webhook_token', encryptSecret(String(b.webhookToken).trim())]);
    }

    await prisma.$transaction(
      updates.map(([key, value]) =>
        prisma.setting.upsert({
          where: { key },
          update: { value, group: key === 'store_whatsapp' ? 'STORE' : 'WHATSAPP' },
          create: { key, value, group: key === 'store_whatsapp' ? 'STORE' : 'WHATSAPP' },
        })
      )
    );

    await logAdminActivity({
      userId: req.user.id,
      action: 'UPDATE_WHATSAPP_CONFIG',
      entityType: 'WHATSAPP',
      details: { provider: b.provider, companyNumber: normalizedCompany, enabled: Boolean(b.enabled) },
      req,
    });

    const cfg = await getRawWhatsAppConfig();
    res.json({ message: 'WhatsApp settings saved securely.', whatsapp: formatPublicSafeConfig(cfg) });
  } catch (err) {
    next(err);
  }
}

async function listWhatsAppLogs(req, res, next) {
  try {
    const { status = 'ALL', templateType = 'ALL', q = '', page = '1', limit = '25' } = req.query;
    const where = {};
    if (status && status !== 'ALL') where.status = status;
    if (templateType && templateType !== 'ALL') where.templateType = templateType;
    if (q && String(q).trim()) {
      const term = String(q).trim();
      where.OR = [
        { toPhone: { contains: term } },
        { message: { contains: term } },
        { errorMessage: { contains: term } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));

    const [total, logs, sent, failed, pending, allTotal] = await Promise.all([
      prisma.whatsAppLog.count({ where }),
      prisma.whatsAppLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
      }),
      prisma.whatsAppLog.count({ where: { status: 'SENT' } }),
      prisma.whatsAppLog.count({ where: { status: 'FAILED' } }),
      prisma.whatsAppLog.count({ where: { status: 'PENDING' } }),
      prisma.whatsAppLog.count(),
    ]);

    res.json({
      logs,
      stats: { total: allTotal, sent, failed, pending },
      pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    next(err);
  }
}

async function sendCustomWhatsApp(req, res, next) {
  try {
    const toPhone = String(req.body.toPhone || '').trim();
    const message = String(req.body.message || '').trim();
    const templateType = req.body.isTest ? 'TEST' : 'CUSTOM';
    if (!toPhone || !message) {
      return res.status(400).json({ message: 'Recipient WhatsApp phone number and message are required.' });
    }

    const result = await sendAndLogWhatsApp({
      toPhone,
      message,
      templateType,
      relatedEntityType: 'ADMIN_WHATSAPP',
      relatedEntityId: req.user.id,
    });

    await logAdminActivity({
      userId: req.user.id,
      action: 'SEND_WHATSAPP',
      entityType: 'WHATSAPP_LOG',
      entityId: result.log?.id,
      details: { toPhone, ok: result.ok },
      req,
    });

    if (!result.ok) {
      return res.status(400).json({ message: result.error, log: result.log });
    }
    res.status(201).json({ message: `WhatsApp message sent to +${result.log.toPhone}!`, log: result.log });
  } catch (err) {
    next(err);
  }
}

async function resendWhatsApp(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const result = await resendWhatsAppById(id);
    if (!result.ok) {
      return res.status(400).json({ message: `Resend failed: ${result.error}`, log: result.log });
    }
    res.json({ message: `WhatsApp message resent to +${result.log.toPhone}!`, log: result.log });
  } catch (err) {
    next(err);
  }
}

async function resendFailedBulk(_req, res, next) {
  try {
    const summary = await resendAllFailedWhatsApp();
    res.json({
      message: `Processed ${summary.totalAttempted} failed message(s): ${summary.sentCount} sent, ${summary.failedCount} failed.`,
      summary,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteWhatsAppLog(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    await prisma.whatsAppLog.delete({ where: { id } });
    res.json({ message: 'WhatsApp log deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getWhatsAppConfig,
  updateWhatsAppConfig,
  listWhatsAppLogs,
  sendCustomWhatsApp,
  resendWhatsApp,
  resendFailedBulk,
  deleteWhatsAppLog,
};
