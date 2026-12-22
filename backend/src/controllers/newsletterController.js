const { prisma } = require('../config/db');
const { logAdminActivity } = require('../utils/activityLog');
const { sendNewsletterWelcomeEmail } = require('../services/emailService');

async function subscribe(req, res, next) {
  try {
    const { email } = req.body;
    const existing = await prisma.newsletterSubscriber.findUnique({ where: { email } });
    if (existing) {
      if (existing.status === 'ACTIVE') {
        return res.status(409).json({ message: 'This email is already subscribed to our newsletter.' });
      }
      await prisma.newsletterSubscriber.update({
        where: { id: existing.id },
        data: { status: 'ACTIVE' },
      });
      return res.json({ message: 'Welcome back! Your newsletter subscription has been reactivated.' });
    }
    const subscriber = await prisma.newsletterSubscriber.create({
      data: { email, status: 'ACTIVE' },
    });
    sendNewsletterWelcomeEmail(email).catch(() => {});
    res.status(201).json({
      message: "Thank you for subscribing to Zuby's Collection.",
      subscriber,
    });
  } catch (err) {
    next(err);
  }
}

async function listSubscribers(req, res, next) {
  try {
    const { q, status } = req.query;
    const where = {};
    if (status && status !== 'ALL') where.status = status;
    if (q && String(q).trim()) where.email = { contains: String(q).trim() };

    const subscribers = await prisma.newsletterSubscriber.findMany({
      where,
      orderBy: { subscribedAt: 'desc' },
    });
    res.json({ subscribers });
  } catch (err) {
    next(err);
  }
}

async function updateSubscriber(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const { status } = req.body;
    if (!['ACTIVE', 'UNSUBSCRIBED'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status.' });
    }
    const subscriber = await prisma.newsletterSubscriber.update({
      where: { id },
      data: { status },
    });
    res.json({ message: 'Subscriber updated.', subscriber });
  } catch (err) {
    next(err);
  }
}

async function deleteSubscriber(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    await prisma.newsletterSubscriber.delete({ where: { id } });
    await logAdminActivity({
      userId: req.user.id,
      action: 'DELETE_SUBSCRIBER',
      entityType: 'NEWSLETTER',
      entityId: id,
      req,
    });
    res.json({ message: 'Subscriber removed.' });
  } catch (err) {
    next(err);
  }
}

async function exportSubscribersCsv(_req, res, next) {
  try {
    const subscribers = await prisma.newsletterSubscriber.findMany({
      orderBy: { subscribedAt: 'desc' },
    });
    const csv = [
      'Email,Status,Subscribed At',
      ...subscribers.map((s) => `"${s.email}","${s.status}","${s.subscribedAt.toISOString()}"`),
    ].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="zubys-subscribers.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

module.exports = { subscribe, listSubscribers, updateSubscriber, deleteSubscriber, exportSubscribersCsv };
