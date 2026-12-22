const { prisma } = require('../config/db');
const { decryptSecret } = require('../utils/crypto');

const WA_KEYS = [
  'whatsapp_enabled',
  'whatsapp_chat_enabled',
  'whatsapp_company_number',
  'whatsapp_default_greeting',
  'whatsapp_provider',
  'whatsapp_meta_phone_id',
  'whatsapp_meta_token',
  'whatsapp_meta_version',
  'whatsapp_twilio_sid',
  'whatsapp_twilio_token',
  'whatsapp_twilio_from',
  'whatsapp_webhook_url',
  'whatsapp_webhook_token',
  'store_whatsapp',
  'store_name',
];

/**
 * Normalizes Pakistani & international numbers to digits-only E.164 (e.g. 0300-1234567 -> 923001234567)
 */
function normalizeWhatsAppPhone(input) {
  let digits = String(input || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('03') && digits.length === 11) {
    digits = '92' + digits.slice(1);
  } else if (digits.startsWith('3') && digits.length === 10) {
    digits = '92' + digits;
  }
  return digits;
}

async function getRawWhatsAppConfig() {
  const rows = await prisma.setting.findMany({ where: { key: { in: WA_KEYS } } });
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));

  const companyNumber = normalizeWhatsAppPhone(
    map.whatsapp_company_number || map.store_whatsapp || ''
  );
  const metaToken = map.whatsapp_meta_token ? decryptSecret(map.whatsapp_meta_token) : '';
  const twilioToken = map.whatsapp_twilio_token ? decryptSecret(map.whatsapp_twilio_token) : '';
  const webhookToken = map.whatsapp_webhook_token ? decryptSecret(map.whatsapp_webhook_token) : '';

  return {
    enabled: map.whatsapp_enabled === 'true',
    chatEnabled: map.whatsapp_chat_enabled !== 'false',
    companyNumber,
    defaultGreeting:
      map.whatsapp_default_greeting ||
      "Assalam-o-Alaikum Zuby's Collection! I would like assistance with your collection.",
    provider: map.whatsapp_provider || 'META_CLOUD',
    metaPhoneId: map.whatsapp_meta_phone_id || '',
    metaToken,
    hasMetaToken: Boolean(metaToken),
    metaVersion: map.whatsapp_meta_version || 'v21.0',
    twilioSid: map.whatsapp_twilio_sid || '',
    twilioToken,
    hasTwilioToken: Boolean(twilioToken),
    twilioFrom: map.whatsapp_twilio_from || '',
    webhookUrl: map.whatsapp_webhook_url || '',
    webhookToken,
    hasWebhookToken: Boolean(webhookToken),
    storeName: map.store_name || "Zuby's Collection",
  };
}

async function dispatchViaProvider(cfg, toDigits, messageText) {
  if (cfg.provider === 'META_CLOUD') {
    if (!cfg.metaPhoneId || !cfg.metaToken) {
      throw new Error(
        'Meta WhatsApp Cloud API credentials are incomplete. Add Phone Number ID & Access Token in Admin > WhatsApp.'
      );
    }
    const url = `https://graph.facebook.com/${cfg.metaVersion}/${encodeURIComponent(cfg.metaPhoneId)}/messages`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.metaToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: toDigits,
        type: 'text',
        text: { preview_url: false, body: messageText },
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `Meta Graph API returned HTTP ${res.status}`);
    }
    return { messageId: data?.messages?.[0]?.id || null };
  }

  if (cfg.provider === 'TWILIO') {
    if (!cfg.twilioSid || !cfg.twilioToken || !cfg.twilioFrom) {
      throw new Error('Twilio WhatsApp credentials (SID, Auth Token, From Number) are incomplete.');
    }
    const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(cfg.twilioSid)}/Messages.json`;
    const auth = Buffer.from(`${cfg.twilioSid}:${cfg.twilioToken}`).toString('base64');
    const body = new URLSearchParams({
      From: cfg.twilioFrom.startsWith('whatsapp:') ? cfg.twilioFrom : `whatsapp:+${normalizeWhatsAppPhone(cfg.twilioFrom)}`,
      To: `whatsapp:+${toDigits}`,
      Body: messageText,
    });
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || `Twilio API returned HTTP ${res.status}`);
    }
    return { messageId: data?.sid || null };
  }

  if (cfg.provider === 'WEBHOOK') {
    if (!cfg.webhookUrl) {
      throw new Error('Custom WhatsApp Gateway Webhook URL is not configured.');
    }
    const res = await fetch(cfg.webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(cfg.webhookToken ? { Authorization: `Bearer ${cfg.webhookToken}` } : {}),
      },
      body: JSON.stringify({
        to: toDigits,
        from: cfg.companyNumber,
        message: messageText,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || data?.error || `Gateway returned HTTP ${res.status}`);
    }
    return { messageId: data?.id || data?.messageId || null };
  }

  throw new Error(`Unsupported WhatsApp provider: ${cfg.provider}`);
}

async function sendAndLogWhatsApp({
  toPhone,
  message,
  templateType = 'CUSTOM',
  relatedEntityType = null,
  relatedEntityId = null,
  existingLogId = null,
}) {
  const cfg = await getRawWhatsAppConfig();
  const normalizedTo = normalizeWhatsAppPhone(toPhone);
  if (!normalizedTo || normalizedTo.length < 10) {
    return { ok: false, error: 'Invalid WhatsApp phone number.' };
  }

  let logRecord;
  if (existingLogId) {
    logRecord = await prisma.whatsAppLog.update({
      where: { id: existingLogId },
      data: {
        fromNumber: cfg.companyNumber || null,
        provider: cfg.provider,
        attempts: { increment: 1 },
        lastAttemptAt: new Date(),
        status: 'PENDING',
      },
    });
  } else {
    logRecord = await prisma.whatsAppLog.create({
      data: {
        toPhone: normalizedTo,
        fromNumber: cfg.companyNumber || null,
        message,
        templateType,
        provider: cfg.provider,
        status: 'PENDING',
        attempts: 1,
        relatedEntityType,
        relatedEntityId: relatedEntityId != null ? String(relatedEntityId) : null,
      },
    });
  }

  try {
    if (!cfg.enabled) {
      throw new Error(
        'Automated WhatsApp API is disabled in Admin > WhatsApp. Enable your provider API & click Resend, or click "Open WhatsApp" to send manually.'
      );
    }
    const { messageId } = await dispatchViaProvider(cfg, normalizedTo, message);
    const updated = await prisma.whatsAppLog.update({
      where: { id: logRecord.id },
      data: {
        status: 'SENT',
        providerMessageId: messageId,
        errorMessage: null,
        sentAt: new Date(),
        lastAttemptAt: new Date(),
      },
    });
    return { ok: true, log: updated };
  } catch (err) {
    const errMsg = err?.message || 'Unknown WhatsApp delivery error';
    const updated = await prisma.whatsAppLog.update({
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

async function resendWhatsAppById(id) {
  const existing = await prisma.whatsAppLog.findUnique({ where: { id } });
  if (!existing) throw Object.assign(new Error('WhatsApp log record not found.'), { status: 404 });
  return sendAndLogWhatsApp({
    toPhone: existing.toPhone,
    message: existing.message,
    templateType: existing.templateType,
    relatedEntityType: existing.relatedEntityType,
    relatedEntityId: existing.relatedEntityId,
    existingLogId: existing.id,
  });
}

async function resendAllFailedWhatsApp() {
  const failed = await prisma.whatsAppLog.findMany({
    where: { status: 'FAILED' },
    orderBy: { createdAt: 'asc' },
    take: 50,
  });
  let sentCount = 0;
  let failedCount = 0;
  for (const row of failed) {
    const res = await resendWhatsAppById(row.id);
    if (res.ok) sentCount += 1;
    else failedCount += 1;
  }
  return { totalAttempted: failed.length, sentCount, failedCount };
}

// ==================== TRANSACTIONAL TEMPLATES ====================

async function sendOrderConfirmationWhatsApp(order) {
  const clientPhone = order.whatsapp || order.customerPhone;
  if (!clientPhone) return null;
  const itemsText = (order.items || [])
    .map((i) => `• ${i.productName}${i.size ? ` (${i.size})` : ''} × ${i.quantity} — PKR ${Math.round(i.lineTotal).toLocaleString()}`)
    .join('\n');

  const message =
    `Assalam-o-Alaikum ${order.customerName}!\n\n` +
    `Thank you for shopping at *Zuby's Collection*.\n` +
    `Your order *${order.orderNumber}* has been received!\n\n` +
    `${itemsText}\n\n` +
    `*Total:* PKR ${Math.round(order.grandTotal).toLocaleString()} (${order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Bank Transfer'})\n` +
    `*Delivery:* ${order.shippingAddress}, ${order.city}\n\n` +
    `We will notify you here as soon as your parcel is dispatched.`;

  return sendAndLogWhatsApp({
    toPhone: clientPhone,
    message,
    templateType: 'ORDER_CONFIRMATION',
    relatedEntityType: 'ORDER',
    relatedEntityId: order.id,
  });
}

async function sendOrderStatusWhatsApp(order, note = '') {
  const clientPhone = order.whatsapp || order.customerPhone;
  if (!clientPhone) return null;
  const message =
    `Assalam-o-Alaikum ${order.customerName},\n\n` +
    `Update on your *Zuby's Collection* order *${order.orderNumber}*:\n` +
    `*Status:* ${order.status}\n` +
    (order.trackingNumber ? `*Tracking #:* ${order.trackingNumber}${order.courierName ? ` (${order.courierName})` : ''}\n` : '') +
    (note ? `*Note:* ${note}\n` : '') +
    `\nThank you for shopping with us!`;

  return sendAndLogWhatsApp({
    toPhone: clientPhone,
    message,
    templateType: 'ORDER_STATUS',
    relatedEntityType: 'ORDER',
    relatedEntityId: order.id,
  });
}

module.exports = {
  normalizeWhatsAppPhone,
  getRawWhatsAppConfig,
  sendAndLogWhatsApp,
  resendWhatsAppById,
  resendAllFailedWhatsApp,
  sendOrderConfirmationWhatsApp,
  sendOrderStatusWhatsApp,
};
