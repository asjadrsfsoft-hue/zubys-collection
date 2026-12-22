const { prisma } = require('../config/db');
const { logAdminActivity } = require('../utils/activityLog');

async function getProductReviews(req, res, next) {
  try {
    const productId = parseInt(req.params.productId, 10);
    const reviews = await prisma.review.findMany({
      where: { productId, status: 'APPROVED' },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
}

async function createReview(req, res, next) {
  try {
    const { productId, reviewerName, rating, title, comment } = req.body;
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) return res.status(404).json({ message: 'Product not found.' });

    let isVerified = false;
    if (req.user) {
      const purchased = await prisma.orderItem.findFirst({
        where: { productId, order: { userId: req.user.id, status: 'DELIVERED' } },
      });
      isVerified = Boolean(purchased);
    }

    const review = await prisma.review.create({
      data: {
        productId,
        userId: req.user?.id || null,
        reviewerName,
        rating,
        title: title || null,
        comment,
        status: 'PENDING',
        isVerified,
      },
    });
    res.status(201).json({
      message: 'Thank you! Your review has been submitted and is awaiting moderation.',
      review,
    });
  } catch (err) {
    next(err);
  }
}

async function adminListReviews(req, res, next) {
  try {
    const { status } = req.query;
    const where = status && status !== 'ALL' ? { status } : {};
    const reviews = await prisma.review.findMany({
      where,
      include: {
        product: { select: { id: true, name: true, slug: true } },
        user: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
}

async function adminUpdateReview(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const { status, rating } = req.body;
    const data = {};
    if (['PENDING', 'APPROVED', 'REJECTED'].includes(status)) data.status = status;
    if (rating && rating >= 1 && rating <= 5) data.rating = parseInt(rating, 10);

    const review = await prisma.review.update({ where: { id }, data });
    await logAdminActivity({
      userId: req.user.id,
      action: 'UPDATE_REVIEW',
      entityType: 'REVIEW',
      entityId: id,
      details: data,
      req,
    });
    res.json({ message: 'Review updated.', review });
  } catch (err) {
    next(err);
  }
}

async function adminDeleteReview(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    await prisma.review.delete({ where: { id } });
    await logAdminActivity({
      userId: req.user.id,
      action: 'DELETE_REVIEW',
      entityType: 'REVIEW',
      entityId: id,
      req,
    });
    res.json({ message: 'Review deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getProductReviews, createReview, adminListReviews, adminUpdateReview, adminDeleteReview };
