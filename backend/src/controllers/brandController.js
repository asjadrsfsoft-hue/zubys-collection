const { prisma } = require('../config/db');
const { slugify } = require('../utils/slug');
const { logAdminActivity } = require('../utils/activityLog');

async function listBrands(req, res, next) {
  try {
    const includeInactive =
      req.query.includeInactive === 'true' &&
      req.user &&
      ['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(req.user.role?.name);

    const where = includeInactive ? {} : { isActive: true };
    if (req.query.featured === 'true') where.isFeatured = true;

    const brands = await prisma.brand.findMany({
      where,
      include: { _count: { select: { products: true } } },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    });
    res.json({ brands });
  } catch (err) {
    next(err);
  }
}

async function getBrandBySlug(req, res, next) {
  try {
    const brand = await prisma.brand.findUnique({
      where: { slug: req.params.slug },
      include: { _count: { select: { products: true } } },
    });
    if (!brand) return res.status(404).json({ message: 'Brand not found.' });
    res.json({ brand });
  } catch (err) {
    next(err);
  }
}

async function createBrand(req, res, next) {
  try {
    const data = req.body;
    const slug = data.slug ? slugify(data.slug) : slugify(data.name);
    const brand = await prisma.brand.create({
      data: {
        name: data.name,
        slug,
        logoUrl: data.logoUrl || null,
        bannerUrl: data.bannerUrl || null,
        description: data.description || null,
        isFeatured: Boolean(data.isFeatured),
        isActive: data.isActive !== false,
        isHouseBrand: Boolean(data.isHouseBrand),
        displayOrder: data.displayOrder ?? 0,
      },
    });
    await logAdminActivity({
      userId: req.user.id,
      action: 'CREATE_BRAND',
      entityType: 'BRAND',
      entityId: brand.id,
      details: { name: brand.name },
      req,
    });
    res.status(201).json({ message: 'Brand created.', brand });
  } catch (err) {
    next(err);
  }
}

async function updateBrand(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const data = req.body;
    const brand = await prisma.brand.update({
      where: { id },
      data: {
        name: data.name,
        slug: data.slug ? slugify(data.slug) : undefined,
        logoUrl: data.logoUrl || null,
        bannerUrl: data.bannerUrl || null,
        description: data.description || null,
        isFeatured: Boolean(data.isFeatured),
        isActive: data.isActive !== false,
        isHouseBrand: Boolean(data.isHouseBrand),
        displayOrder: data.displayOrder ?? 0,
      },
    });
    await logAdminActivity({
      userId: req.user.id,
      action: 'UPDATE_BRAND',
      entityType: 'BRAND',
      entityId: id,
      details: { name: brand.name },
      req,
    });
    res.json({ message: 'Brand updated.', brand });
  } catch (err) {
    next(err);
  }
}

async function deleteBrand(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const count = await prisma.product.count({ where: { brandId: id } });
    if (count > 0) {
      return res.status(400).json({
        message: `Cannot delete brand with ${count} assigned products. Reassign products first.`,
      });
    }
    const brand = await prisma.brand.delete({ where: { id } });
    await logAdminActivity({
      userId: req.user.id,
      action: 'DELETE_BRAND',
      entityType: 'BRAND',
      entityId: id,
      details: { name: brand.name },
      req,
    });
    res.json({ message: 'Brand deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { listBrands, getBrandBySlug, createBrand, updateBrand, deleteBrand };
