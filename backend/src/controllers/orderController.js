const { prisma } = require('../config/db');
const { resolveCart } = require('./cartController');
const { getEffectiveUnitPrice, evaluateCoupon, getShippingConfig } = require('../utils/pricing');
const { generateOrderNumber } = require('../utils/slug');
const { logAdminActivity } = require('../utils/activityLog');
const { sendOrderConfirmationEmails, sendOrderStatusEmail } = require('../services/emailService');
const { sendOrderConfirmationWhatsApp, sendOrderStatusWhatsApp } = require('../services/whatsappService');

async function createOrder(req, res, next) {
  try {
    const payload = req.body;
    const cart = await resolveCart(req, res, false);
    if (!cart) {
      return res.status(400).json({ message: 'Your shopping bag is empty.' });
    }

    const cartItems = await prisma.cartItem.findMany({
      where: { cartId: cart.id },
      include: {
        product: {
          include: {
            brand: true,
            images: { orderBy: [{ isFeatured: 'desc' }, { displayOrder: 'asc' }] },
          },
        },
        variant: true,
      },
    });

    if (cartItems.length === 0) {
      return res.status(400).json({ message: 'Your shopping bag is empty.' });
    }

    // Server-side stock & price calculation — never trust frontend totals
    let subtotal = 0;
    const preparedItems = [];
    for (const item of cartItems) {
      if (!item.product.isPublished) {
        return res.status(400).json({ message: `${item.product.name} is no longer available.` });
      }
      const availableStock = item.variant ? item.variant.stockQuantity : item.product.stockQuantity;
      if (item.quantity > availableStock) {
        return res.status(400).json({
          message: `Insufficient stock for ${item.product.name}${item.variant ? ` (${item.variant.size} / ${item.variant.color})` : ''}. Available: ${availableStock}.`,
        });
      }
      const unitPrice = getEffectiveUnitPrice(item.product, item.variant);
      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;
      const featuredImage = item.product.images?.find((img) => img.isFeatured) || item.product.images?.[0];
      preparedItems.push({
        productId: item.productId,
        variantId: item.variantId,
        productName: item.product.name,
        brandName: item.product.brand?.name || "Zuby's Collection",
        sku: item.variant?.sku || item.product.sku,
        size: item.variant?.size || null,
        color: item.variant?.color || null,
        imageUrl: featuredImage?.url || null,
        unitPrice,
        quantity: item.quantity,
        lineTotal,
      });
    }

    const couponCode = payload.couponCode || cart.couponCode || null;
    const { coupon, discountAmount, error: couponError } = couponCode
      ? await evaluateCoupon(couponCode, subtotal)
      : { coupon: null, discountAmount: 0, error: null };

    if (couponCode && couponError) {
      return res.status(400).json({ message: couponError });
    }

    const { shippingCharges, freeShippingThreshold } = await getShippingConfig();
    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const shippingCost =
      freeShippingThreshold > 0 && afterDiscount >= freeShippingThreshold ? 0 : shippingCharges;
    const grandTotal = afterDiscount + shippingCost;

    const orderNumber = generateOrderNumber();

    // Atomic SQLite transaction: verify & decrement stock, create order + items + status history + coupon usage, clear cart
    const order = await prisma.$transaction(async (tx) => {
      for (const item of preparedItems) {
        if (item.variantId) {
          const updatedVariant = await tx.productVariant.updateMany({
            where: { id: item.variantId, stockQuantity: { gte: item.quantity } },
            data: { stockQuantity: { decrement: item.quantity } },
          });
          if (updatedVariant.count === 0) {
            throw Object.assign(new Error(`Stock changed for ${item.productName}. Please review your bag.`), { status: 409 });
          }
          // Sync aggregate product stock
          await tx.product.update({
            where: { id: item.productId },
            data: { stockQuantity: { decrement: item.quantity } },
          });
        } else {
          const updatedProduct = await tx.product.updateMany({
            where: { id: item.productId, stockQuantity: { gte: item.quantity } },
            data: { stockQuantity: { decrement: item.quantity } },
          });
          if (updatedProduct.count === 0) {
            throw Object.assign(new Error(`Stock changed for ${item.productName}. Please review your bag.`), { status: 409 });
          }
        }
      }

      const created = await tx.order.create({
        data: {
          orderNumber,
          userId: req.user?.id || null,
          customerName: payload.customerName,
          customerEmail: payload.customerEmail,
          customerPhone: payload.customerPhone,
          whatsapp: payload.whatsapp || null,
          shippingAddress: payload.shippingAddress,
          city: payload.city,
          province: payload.province,
          postalCode: payload.postalCode || null,
          paymentMethod: payload.paymentMethod,
          paymentStatus: 'PENDING', // Never auto-mark online/bank payments as PAID
          status: 'PENDING',
          subtotal,
          discountAmount,
          shippingCost,
          grandTotal,
          couponId: coupon?.id || null,
          couponCode: coupon?.code || null,
          customerNotes: payload.customerNotes || null,
          items: { create: preparedItems },
          statusHistory: {
            create: {
              status: 'PENDING',
              note:
                payload.paymentMethod === 'BANK_TRANSFER'
                  ? 'Order placed via Bank Transfer. Awaiting payment verification.'
                  : 'Order placed via Cash on Delivery. Pending confirmation.',
            },
          },
        },
        include: {
          items: true,
          statusHistory: { orderBy: { createdAt: 'desc' } },
        },
      });

      if (coupon) {
        await tx.coupon.update({
          where: { id: coupon.id },
          data: { usedCount: { increment: 1 } },
        });
        await tx.couponUsage.create({
          data: {
            couponId: coupon.id,
            userId: req.user?.id || null,
            orderId: created.id,
            discount: discountAmount,
          },
        });
      }

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.cart.update({ where: { id: cart.id }, data: { couponCode: null } });

      return created;
    });

    // Trigger order confirmation & admin alert emails + client WhatsApp notification
    sendOrderConfirmationEmails(order).catch(() => {});
    sendOrderConfirmationWhatsApp(order).catch(() => {});

    res.status(201).json({
      message: 'Order placed successfully.',
      order,
    });
  } catch (err) {
    next(err);
  }
}

async function trackOrder(req, res, next) {
  try {
    const orderNumber = String(req.query.orderNumber || req.params.orderNumber || '').trim().toUpperCase();
    const email = String(req.query.email || '').trim().toLowerCase();

    if (!orderNumber) {
      return res.status(400).json({ message: 'Please enter an order number.' });
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!order) {
      return res.status(404).json({ message: 'No order found with that order number.' });
    }

    // Require email match unless the requester owns the order or is admin
    const isOwner = req.user && order.userId === req.user.id;
    const isAdmin = req.user && ['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(req.user.role?.name);
    if (!isOwner && !isAdmin && email && order.customerEmail.toLowerCase() !== email) {
      return res.status(403).json({ message: 'Email does not match this order.' });
    }

    // Return sanitized tracking response (avoid exposing internal notes or sensitive info publicly)
    res.json({
      order: {
        orderNumber: order.orderNumber,
        status: order.status,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        city: order.city,
        province: order.province,
        subtotal: order.subtotal,
        discountAmount: order.discountAmount,
        shippingCost: order.shippingCost,
        grandTotal: order.grandTotal,
        trackingNumber: order.trackingNumber,
        courierName: order.courierName,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        items: order.items,
        statusHistory: order.statusHistory.map((h) => ({
          status: h.status,
          note: h.note,
          createdAt: h.createdAt,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getMyOrders(req, res, next) {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
}

async function getMyOrderById(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ message: 'Invalid order ID.' });

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!order || order.userId !== req.user.id) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    res.json({ order });
  } catch (err) {
    next(err);
  }
}

async function adminListOrders(req, res, next) {
  try {
    const { q, status, paymentStatus, page = '1', limit = '20' } = req.query;
    const where = {};
    if (status && status !== 'ALL') where.status = status;
    if (paymentStatus && paymentStatus !== 'ALL') where.paymentStatus = paymentStatus;
    if (q && String(q).trim()) {
      const term = String(q).trim();
      where.OR = [
        { orderNumber: { contains: term } },
        { customerName: { contains: term } },
        { customerEmail: { contains: term } },
        { customerPhone: { contains: term } },
        { city: { contains: term } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        include: {
          items: true,
          statusHistory: { orderBy: { createdAt: 'desc' } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
      }),
    ]);

    res.json({
      orders,
      pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    next(err);
  }
}

async function adminGetOrder(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
        statusHistory: {
          include: { adminUser: { select: { id: true, fullName: true } } },
          orderBy: { createdAt: 'desc' },
        },
        user: { select: { id: true, fullName: true, email: true, phone: true } },
      },
    });
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    res.json({ order });
  } catch (err) {
    next(err);
  }
}

async function adminUpdateOrder(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const { status, paymentStatus, trackingNumber, courierName, internalNotes, statusNote } = req.body;

    const existing = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!existing) return res.status(404).json({ message: 'Order not found.' });

    const updated = await prisma.$transaction(async (tx) => {
      // Restore stock safely if transitioning into CANCELLED or RETURNED for the first time
      const restoring =
        status &&
        ['CANCELLED', 'RETURNED'].includes(status) &&
        !['CANCELLED', 'RETURNED'].includes(existing.status);

      if (restoring) {
        for (const item of existing.items) {
          if (item.variantId) {
            await tx.productVariant.updateMany({
              where: { id: item.variantId },
              data: { stockQuantity: { increment: item.quantity } },
            });
          }
          if (item.productId) {
            await tx.product.updateMany({
              where: { id: item.productId },
              data: { stockQuantity: { increment: item.quantity } },
            });
          }
        }
      }

      const order = await tx.order.update({
        where: { id },
        data: {
          status: status || existing.status,
          paymentStatus: paymentStatus || existing.paymentStatus,
          trackingNumber: trackingNumber !== undefined ? trackingNumber : existing.trackingNumber,
          courierName: courierName !== undefined ? courierName : existing.courierName,
          internalNotes: internalNotes !== undefined ? internalNotes : existing.internalNotes,
        },
        include: {
          items: true,
          statusHistory: { orderBy: { createdAt: 'desc' } },
        },
      });

      if (status && status !== existing.status) {
        await tx.orderStatusHistory.create({
          data: {
            orderId: id,
            status,
            note: statusNote || `Status updated from ${existing.status} to ${status}.`,
            changedBy: req.user.id,
          },
        });
      }

      return tx.order.findUnique({
        where: { id },
        include: {
          items: true,
          statusHistory: {
            include: { adminUser: { select: { id: true, fullName: true } } },
            orderBy: { createdAt: 'desc' },
          },
        },
      });
    });

    await logAdminActivity({
      userId: req.user.id,
      action: 'UPDATE_ORDER',
      entityType: 'ORDER',
      entityId: id,
      details: { orderNumber: existing.orderNumber, status, paymentStatus, trackingNumber },
      req,
    });

    if ((status && status !== existing.status) || (trackingNumber && trackingNumber !== existing.trackingNumber)) {
      sendOrderStatusEmail(updated, statusNote || '').catch(() => {});
      sendOrderStatusWhatsApp(updated, statusNote || '').catch(() => {});
    }

    res.json({ message: 'Order updated successfully.', order: updated });
  } catch (err) {
    next(err);
  }
}

async function adminExportOrdersCsv(req, res, next) {
  try {
    const orders = await prisma.order.findMany({
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });

    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'Order Number',
      'Date',
      'Customer',
      'Email',
      'Phone',
      'City',
      'Province',
      'Items',
      'Subtotal (PKR)',
      'Discount (PKR)',
      'Shipping (PKR)',
      'Grand Total (PKR)',
      'Payment Method',
      'Payment Status',
      'Order Status',
      'Tracking Number',
    ];
    const rows = orders.map((o) => [
      o.orderNumber,
      o.createdAt.toISOString(),
      o.customerName,
      o.customerEmail,
      o.customerPhone,
      o.city,
      o.province,
      o.items.map((i) => `${i.productName} x${i.quantity}`).join('; '),
      o.subtotal,
      o.discountAmount,
      o.shippingCost,
      o.grandTotal,
      o.paymentMethod,
      o.paymentStatus,
      o.status,
      o.trackingNumber || '',
    ]);

    const csv = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="zubys-orders.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createOrder,
  trackOrder,
  getMyOrders,
  getMyOrderById,
  adminListOrders,
  adminGetOrder,
  adminUpdateOrder,
  adminExportOrdersCsv,
};
