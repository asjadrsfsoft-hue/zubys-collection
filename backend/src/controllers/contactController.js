const { prisma } = require('../config/db');
const { logAdminActivity } = require('../utils/activityLog');
const {
  sendContactNotificationEmail,
  sendAndLogEmail,
  wrapLuxuryTemplate,
} = require('../services/emailService');

async function submitContact(req, res, next) {
  try {
    const { name, email, phone, subject, message } = req.body;

    const record = await prisma.contactMessage.create({
      data: {
        name,
        email,
        phone: phone || null,
        subject,
        message,
        status: 'NEW',
      },
    });

    await logAdminActivity({
      action: 'CONTACT_INQUIRY',
      entityType: 'CONTACT',
      entityId: record.id,
      details: { name, email, phone, subject },
      req,
    });

    sendContactNotificationEmail({ name, email, phone, subject, message }).catch(() => {});

    res.status(201).json({
      message: "Thank you for reaching out to Zuby's Collection. Our client care team will respond shortly.",
      inquiry: record,
    });
  } catch (err) {
    next(err);
  }
}

async function listInquiries(req, res, next) {
  try {
    const { status = 'ALL', q = '' } = req.query;
    const where = {};
    if (status && status !== 'ALL') where.status = status;
    if (q && String(q).trim()) {
      const term = String(q).trim();
      where.OR = [
        { name: { contains: term } },
        { email: { contains: term } },
        { phone: { contains: term } },
        { subject: { contains: term } },
        { message: { contains: term } },
      ];
    }

    const [inquiries, total, newCount, readCount, repliedCount, archivedCount] = await Promise.all([
      prisma.contactMessage.findMany({ where, orderBy: { createdAt: 'desc' } }),
      prisma.contactMessage.count(),
      prisma.contactMessage.count({ where: { status: 'NEW' } }),
      prisma.contactMessage.count({ where: { status: 'READ' } }),
      prisma.contactMessage.count({ where: { status: 'REPLIED' } }),
      prisma.contactMessage.count({ where: { status: 'ARCHIVED' } }),
    ]);

    res.json({
      inquiries,
      stats: { total, newCount, readCount, repliedCount, archivedCount },
    });
  } catch (err) {
    next(err);
  }
}

async function updateInquiryStatus(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const { status } = req.body;
    if (!['NEW', 'READ', 'REPLIED', 'ARCHIVED'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status.' });
    }
    const inquiry = await prisma.contactMessage.update({
      where: { id },
      data: { status },
    });
    res.json({ message: 'Inquiry status updated.', inquiry });
  } catch (err) {
    next(err);
  }
}

async function replyToInquiry(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const replyMessage = String(req.body.replyMessage || '').trim();
    if (!replyMessage) {
      return res.status(400).json({ message: 'Please write a reply message.' });
    }

    const inquiry = await prisma.contactMessage.findUnique({ where: { id } });
    if (!inquiry) return res.status(404).json({ message: 'Contact inquiry not found.' });

    const safeReply = replyMessage.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const safeOriginal = inquiry.message.replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const htmlBody = wrapLuxuryTemplate({
      title: `Re: ${inquiry.subject}`,
      preheader: `Response from Zuby's Collection Client Care.`,
      bodyHtml: `
        <p>Dear ${inquiry.name},</p>
        <div style="white-space:pre-line;line-height:1.7;">${safeReply}</div>
        <hr style="border:none;border-top:1px solid #EAE8E4;margin:24px 0;" />
        <p style="font-size:12px;color:#737373;margin-bottom:6px;"><strong>Your Original Message:</strong></p>
        <div style="background:#F7F5F0;padding:12px 14px;font-size:12px;color:#555;white-space:pre-line;">${safeOriginal}</div>
      `,
    });

    const emailRes = await sendAndLogEmail({
      toEmail: inquiry.email,
      subject: `Re: ${inquiry.subject} — Zuby's Collection`,
      templateType: 'CONTACT_REPLY',
      htmlBody,
      textBody: `Dear ${inquiry.name},\n\n${replyMessage}\n\n---\nZuby's Collection Client Care`,
      relatedEntityType: 'CONTACT',
      relatedEntityId: inquiry.id,
    });

    const updated = await prisma.contactMessage.update({
      where: { id },
      data: {
        adminReply: replyMessage,
        repliedAt: new Date(),
        repliedBy: req.user.id,
        status: 'REPLIED',
      },
    });

    await logAdminActivity({
      userId: req.user.id,
      action: 'REPLY_CONTACT_INQUIRY',
      entityType: 'CONTACT',
      entityId: id,
      details: { toEmail: inquiry.email, emailSent: emailRes.ok },
      req,
    });

    if (!emailRes.ok) {
      return res.status(400).json({
        message: `Reply saved, but email delivery failed: ${emailRes.error}`,
        inquiry: updated,
      });
    }

    res.json({
      message: `Reply sent to ${inquiry.email}!`,
      inquiry: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteInquiry(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    await prisma.contactMessage.delete({ where: { id } });
    await logAdminActivity({
      userId: req.user.id,
      action: 'DELETE_CONTACT_INQUIRY',
      entityType: 'CONTACT',
      entityId: id,
      req,
    });
    res.json({ message: 'Contact inquiry deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  submitContact,
  listInquiries,
  updateInquiryStatus,
  replyToInquiry,
  deleteInquiry,
};
