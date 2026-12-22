const { prisma } = require('../config/db');
const { logAdminActivity } = require('../utils/activityLog');

async function listBanners(req, res, next) {
  try {
    const includeInactive =
      req.query.includeInactive === 'true' &&
      req.user &&
      ['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(req.user.role?.name);

    const where = includeInactive ? {} : { isActive: true };
    if (req.query.position) where.position = req.query.position;

    const banners = await prisma.banner.findMany({
      where,
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
    });
    res.json({ banners });
  } catch (err) {
    next(err);
  }
}

async function createBanner(req, res, next) {
  try {
    const d = req.body;
    const banner = await prisma.banner.create({
      data: {
        title: d.title,
        subtitle: d.subtitle || null,
        description: d.description || null,
        ctaText: d.ctaText || null,
        ctaUrl: d.ctaUrl || null,
        desktopImage: d.desktopImage,
        mobileImage: d.mobileImage || null,
        position: d.position,
        displayOrder: d.displayOrder ?? 0,
        isActive: d.isActive !== false,
      },
    });
    await logAdminActivity({
      userId: req.user.id,
      action: 'CREATE_BANNER',
      entityType: 'BANNER',
      entityId: banner.id,
      details: { title: banner.title, position: banner.position },
      req,
    });
    res.status(201).json({ message: 'Banner created.', banner });
  } catch (err) {
    next(err);
  }
}

async function updateBanner(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const d = req.body;
    const banner = await prisma.banner.update({
      where: { id },
      data: {
        title: d.title,
        subtitle: d.subtitle || null,
        description: d.description || null,
        ctaText: d.ctaText || null,
        ctaUrl: d.ctaUrl || null,
        desktopImage: d.desktopImage,
        mobileImage: d.mobileImage || null,
        position: d.position,
        displayOrder: d.displayOrder ?? 0,
        isActive: d.isActive !== false,
      },
    });
    await logAdminActivity({
      userId: req.user.id,
      action: 'UPDATE_BANNER',
      entityType: 'BANNER',
      entityId: id,
      details: { title: banner.title },
      req,
    });
    res.json({ message: 'Banner updated.', banner });
  } catch (err) {
    next(err);
  }
}

async function deleteBanner(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const banner = await prisma.banner.delete({ where: { id } });
    await logAdminActivity({
      userId: req.user.id,
      action: 'DELETE_BANNER',
      entityType: 'BANNER',
      entityId: id,
      details: { title: banner.title },
      req,
    });
    res.json({ message: 'Banner deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { listBanners, createBanner, updateBanner, deleteBanner };
