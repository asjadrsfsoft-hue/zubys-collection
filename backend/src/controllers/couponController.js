const { prisma } = require('../config/db');
const { evaluateCoupon } = require('../utils/pricing');
const { logAdminActivity } = require('../utils/activityLog');

async function validateCouponPublic(req, res, next) {
  try {
    const code = String(req.body.code || '').trim().toUpperCase();
    const subtotal = parseFloat(req.body.subtotal || '0') || 0;
    const { coupon, discountAmount, error } = await evaluateCoupon(code, subtotal);
    if (error) return res.status(400).json({ message: error });
    res.json({
      valid: true,
      discountAmount,
      coupon: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        minOrderAmount: coupon.minOrderAmount,
        maxDiscount: coupon.maxDiscount,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listCoupons(_req, res, next) {
  try {
    const coupons = await prisma.coupon.findMany({
      include: { _count: { select: { usages: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ coupons });
  } catch (err) {
    next(err);
  }
}

async function createCoupon(req, res, next) {
  try {
    const d = req.body;
    const coupon = await prisma.coupon.create({
      data: {
        code: d.code,
        description: d.description || null,
        discountType: d.discountType,
        discountValue: d.discountValue,
        minOrderAmount: d.minOrderAmount ?? 0,
        maxDiscount: d.maxDiscount || null,
        usageLimit: d.usageLimit || null,
        startsAt: d.startsAt ? new Date(d.startsAt) : null,
        expiresAt: d.expiresAt ? new Date(d.expiresAt) : null,
        isActive: d.isActive !== false,
      },
    });
    await logAdminActivity({
      userId: req.user.id,
      action: 'CREATE_COUPON',
      entityType: 'COUPON',
      entityId: coupon.id,
      details: { code: coupon.code },
      req,
    });
    res.status(201).json({ message: 'Coupon created.', coupon });
  } catch (err) {
    next(err);
  }
}

async function updateCoupon(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const d = req.body;
    const coupon = await prisma.coupon.update({
      where: { id },
      data: {
        code: d.code,
        description: d.description || null,
        discountType: d.discountType,
        discountValue: d.discountValue,
        minOrderAmount: d.minOrderAmount ?? 0,
        maxDiscount: d.maxDiscount || null,
        usageLimit: d.usageLimit || null,
        startsAt: d.startsAt ? new Date(d.startsAt) : null,
        expiresAt: d.expiresAt ? new Date(d.expiresAt) : null,
        isActive: d.isActive !== false,
      },
    });
    await logAdminActivity({
      userId: req.user.id,
      action: 'UPDATE_COUPON',
      entityType: 'COUPON',
      entityId: id,
      details: { code: coupon.code },
      req,
    });
    res.json({ message: 'Coupon updated.', coupon });
  } catch (err) {
    next(err);
  }
}

async function deleteCoupon(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const coupon = await prisma.coupon.delete({ where: { id } });
    await logAdminActivity({
      userId: req.user.id,
      action: 'DELETE_COUPON',
      entityType: 'COUPON',
      entityId: id,
      details: { code: coupon.code },
      req,
    });
    res.json({ message: 'Coupon deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { validateCouponPublic, listCoupons, createCoupon, updateCoupon, deleteCoupon };
