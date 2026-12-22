const { prisma } = require('../config/db');
const { sanitizeUser } = require('../utils/slug');
const { logAdminActivity } = require('../utils/activityLog');
const { createDatabaseBackup, listBackups } = require('../utils/backup');
const { sendContactNotificationEmail } = require('../services/emailService');

function buildDateFilter(period, from, to) {
  const now = new Date();
  let start = null;
  let end = to ? new Date(to) : now;
  if (from) {
    start = new Date(from);
  } else if (period === 'daily') {
    start = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  } else if (period === 'weekly') {
    start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (period === 'monthly') {
    start = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
  } else if (period === 'yearly') {
    start = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
  }
  return start ? { gte: start, lte: end } : undefined;
}

async function getDashboardStats(req, res, next) {
  try {
    const { period = 'all', from, to } = req.query;
    const dateFilter = buildDateFilter(period, from, to);
    const orderWhere = dateFilter ? { createdAt: dateFilter } : {};

    const [
      orders,
      totalCustomers,
      totalProducts,
      lowStockProducts,
      recentOrders,
      recentCustomers,
      allCategories,
    ] = await Promise.all([
      prisma.order.findMany({
        where: orderWhere,
        include: {
          items: {
            include: {
              product: { select: { categoryId: true, category: { select: { name: true } } } },
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.user.count({ where: { role: { name: 'CUSTOMER' } } }),
      prisma.product.count(),
      prisma.product.findMany({
        where: { stockQuantity: { lte: 5 } },
        select: { id: true, name: true, sku: true, stockQuantity: true, lowStockThreshold: true },
        orderBy: { stockQuantity: 'asc' },
        take: 10,
      }),
      prisma.order.findMany({
        include: { items: true },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
      prisma.user.findMany({
        where: { role: { name: 'CUSTOMER' } },
        include: { _count: { select: { orders: true } } },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
      prisma.category.findMany({ select: { id: true, name: true } }),
    ]);

    const nonCancelledOrders = orders.filter((o) => !['CANCELLED', 'RETURNED'].includes(o.status));
    const totalRevenue = nonCancelledOrders.reduce((s, o) => s + o.grandTotal, 0);
    const totalOrders = orders.length;
    const pendingOrders = orders.filter((o) => ['PENDING', 'CONFIRMED', 'PROCESSING'].includes(o.status)).length;
    const completedOrders = orders.filter((o) => o.status === 'DELIVERED').length;
    const cancelledOrders = orders.filter((o) => ['CANCELLED', 'RETURNED'].includes(o.status)).length;

    // 1. Revenue Over Time (grouped by day or month)
    const revenueMap = new Map();
    const monthlyMap = new Map();
    const statusMap = new Map();
    const topProductMap = new Map();
    const categorySalesMap = new Map();

    for (const o of orders) {
      statusMap.set(o.status, (statusMap.get(o.status) || 0) + 1);
      if (['CANCELLED', 'RETURNED'].includes(o.status)) continue;

      const dayKey = o.createdAt.toISOString().slice(0, 10);
      revenueMap.set(dayKey, (revenueMap.get(dayKey) || 0) + o.grandTotal);

      const monthKey = o.createdAt.toLocaleString('en-US', { month: 'short', year: 'numeric' });
      const prevM = monthlyMap.get(monthKey) || { month: monthKey, revenue: 0, orders: 0 };
      prevM.revenue += o.grandTotal;
      prevM.orders += 1;
      monthlyMap.set(monthKey, prevM);

      for (const item of o.items) {
        const pEntry = topProductMap.get(item.productName) || { name: item.productName, units: 0, revenue: 0 };
        pEntry.units += item.quantity;
        pEntry.revenue += item.lineTotal;
        topProductMap.set(item.productName, pEntry);

        const catName = item.product?.category?.name || 'Other';
        categorySalesMap.set(catName, (categorySalesMap.get(catName) || 0) + item.lineTotal);
      }
    }

    const revenueSeries = Array.from(revenueMap.entries()).map(([date, revenue]) => ({ date, revenue }));
    const monthlySales = Array.from(monthlyMap.values());
    const orderStatusBreakdown = Array.from(statusMap.entries()).map(([status, count]) => ({ status, count }));
    const topSellingProducts = Array.from(topProductMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);
    const salesByCategory = Array.from(categorySalesMap.entries())
      .map(([category, revenue]) => ({ category, revenue }))
      .sort((a, b) => b.revenue - a.revenue);

    res.json({
      kpis: {
        totalRevenue,
        totalOrders,
        totalCustomers,
        totalProducts,
        pendingOrders,
        completedOrders,
        cancelledOrders,
        lowStockCount: lowStockProducts.length,
      },
      lowStockProducts,
      charts: {
        revenueSeries,
        monthlySales,
        orderStatusBreakdown,
        topSellingProducts,
        salesByCategory,
      },
      recentOrders,
      recentCustomers: recentCustomers.map((c) => ({
        ...sanitizeUser(c),
        orderCount: c._count.orders,
      })),
      categoryCount: allCategories.length,
    });
  } catch (err) {
    next(err);
  }
}

async function listCustomers(req, res, next) {
  try {
    const { q, status } = req.query;
    const where = { role: { name: 'CUSTOMER' } };
    if (status === 'ACTIVE') where.isActive = true;
    if (status === 'INACTIVE') where.isActive = false;
    if (q && String(q).trim()) {
      const term = String(q).trim();
      where.OR = [
        { fullName: { contains: term } },
        { email: { contains: term } },
        { phone: { contains: term } },
      ];
    }

    const customers = await prisma.user.findMany({
      where,
      include: {
        role: true,
        orders: { select: { id: true, grandTotal: true, status: true } },
        addresses: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      customers: customers.map((c) => ({
        ...sanitizeUser(c),
        orderCount: c.orders.length,
        totalSpent: c.orders
          .filter((o) => !['CANCELLED', 'RETURNED'].includes(o.status))
          .reduce((s, o) => s + o.grandTotal, 0),
        addresses: c.addresses,
      })),
    });
  } catch (err) {
    next(err);
  }
}

async function getCustomerDetail(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const customer = await prisma.user.findUnique({
      where: { id },
      include: {
        role: true,
        addresses: true,
        orders: { include: { items: true }, orderBy: { createdAt: 'desc' } },
      },
    });
    if (!customer) return res.status(404).json({ message: 'Customer not found.' });
    res.json({ customer: sanitizeUser(customer) });
  } catch (err) {
    next(err);
  }
}

async function updateCustomer(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const { fullName, phone, whatsapp, isActive } = req.body;
    const updated = await prisma.user.update({
      where: { id },
      data: {
        fullName: fullName !== undefined ? fullName : undefined,
        phone: phone !== undefined ? phone : undefined,
        whatsapp: whatsapp !== undefined ? whatsapp : undefined,
        isActive: isActive !== undefined ? Boolean(isActive) : undefined,
      },
      include: { role: true },
    });
    await logAdminActivity({
      userId: req.user.id,
      action: 'UPDATE_CUSTOMER',
      entityType: 'USER',
      entityId: id,
      details: { isActive: updated.isActive },
      req,
    });
    res.json({ message: 'Customer updated.', customer: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
}

async function deleteCustomer(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (id === req.user.id) {
      return res.status(400).json({ message: 'You cannot delete your own account.' });
    }
    const target = await prisma.user.findUnique({ where: { id }, include: { role: true } });
    if (!target) return res.status(404).json({ message: 'Customer not found.' });
    if (target.role?.name !== 'CUSTOMER') {
      return res.status(403).json({ message: 'Only customer accounts can be deleted from customer management.' });
    }
    await prisma.user.delete({ where: { id } });
    await logAdminActivity({
      userId: req.user.id,
      action: 'DELETE_CUSTOMER',
      entityType: 'USER',
      entityId: id,
      details: { email: target.email },
      req,
    });
    res.json({ message: 'Customer account deleted safely.' });
  } catch (err) {
    next(err);
  }
}

const PRIVATE_SETTING_PREFIXES = ['smtp_', 'whatsapp_meta_', 'whatsapp_twilio_', 'whatsapp_webhook_', 'whatsapp_provider', 'whatsapp_enabled'];

function isPrivateSettingKey(key) {
  const k = String(key || '');
  return PRIVATE_SETTING_PREFIXES.some((p) => k.startsWith(p));
}

async function getPublicSettings(_req, res, next) {
  try {
    const rows = await prisma.setting.findMany();
    const settings = Object.fromEntries(rows.filter((r) => !isPrivateSettingKey(r.key)).map((r) => [r.key, r.value]));
    res.json({ settings });
  } catch (err) {
    next(err);
  }
}

async function updateSettings(req, res, next) {
  try {
    const updates = req.body.settings || req.body;
    if (!updates || typeof updates !== 'object') {
      return res.status(400).json({ message: 'Invalid settings payload.' });
    }

    const entries = Object.entries(updates).filter(([key]) => !isPrivateSettingKey(key));
    await prisma.$transaction(
      entries.map(([key, value]) =>
        prisma.setting.upsert({
          where: { key },
          update: { value: String(value ?? '') },
          create: { key, value: String(value ?? ''), group: 'GENERAL' },
        })
      )
    );

    await logAdminActivity({
      userId: req.user.id,
      action: 'UPDATE_SETTINGS',
      entityType: 'SETTING',
      details: { keys: entries.map(([k]) => k) },
      req,
    });

    const rows = await prisma.setting.findMany();
    res.json({
      message: 'Settings saved successfully.',
      settings: Object.fromEntries(rows.filter((r) => !isPrivateSettingKey(r.key)).map((r) => [r.key, r.value])),
    });
  } catch (err) {
    next(err);
  }
}

async function getActivityLogs(_req, res, next) {
  try {
    const logs = await prisma.adminActivityLog.findMany({
      include: { user: { select: { id: true, fullName: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ logs });
  } catch (err) {
    next(err);
  }
}

async function triggerBackup(req, res, next) {
  try {
    const backupInfo = await createDatabaseBackup('admin');
    await logAdminActivity({
      userId: req.user.id,
      action: 'DATABASE_BACKUP',
      entityType: 'DATABASE',
      details: { filename: backupInfo.filename },
      req,
    });
    res.status(201).json({ message: 'Database backup created successfully.', backup: backupInfo, backups: listBackups() });
  } catch (err) {
    next(err);
  }
}

async function getBackups(_req, res) {
  res.json({ backups: listBackups() });
}

async function submitContactForm(req, res, next) {
  try {
    const { name, email, phone, subject, message } = req.body;
    await logAdminActivity({
      action: 'CONTACT_INQUIRY',
      entityType: 'CONTACT',
      details: { name, email, phone, subject, message },
      req,
    });
    // Send admin notification email asynchronously & log delivery status
    sendContactNotificationEmail({ name, email, phone, subject, message }).catch(() => {});
    res.status(201).json({
      message: "Thank you for reaching out to Zuby's Collection. Our client care team will respond shortly.",
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboardStats,
  listCustomers,
  getCustomerDetail,
  updateCustomer,
  deleteCustomer,
  getPublicSettings,
  updateSettings,
  getActivityLogs,
  triggerBackup,
  getBackups,
  submitContactForm,
};
