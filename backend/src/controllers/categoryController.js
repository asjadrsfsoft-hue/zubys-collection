const { prisma } = require('../config/db');
const { slugify } = require('../utils/slug');
const { logAdminActivity } = require('../utils/activityLog');

async function listCategories(req, res, next) {
  try {
    const includeInactive =
      req.query.includeInactive === 'true' &&
      req.user &&
      ['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(req.user.role?.name);

    const where = includeInactive ? {} : { isActive: true };
    const categories = await prisma.category.findMany({
      where,
      include: {
        parent: { select: { id: true, name: true, slug: true } },
        children: {
          where: includeInactive ? {} : { isActive: true },
          orderBy: { displayOrder: 'asc' },
        },
        _count: { select: { products: true, subcategoryProducts: true } },
      },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    });
    res.json({ categories });
  } catch (err) {
    next(err);
  }
}

async function getCategoryBySlug(req, res, next) {
  try {
    const category = await prisma.category.findUnique({
      where: { slug: req.params.slug },
      include: {
        parent: true,
        children: { where: { isActive: true }, orderBy: { displayOrder: 'asc' } },
      },
    });
    if (!category) return res.status(404).json({ message: 'Category not found.' });
    res.json({ category });
  } catch (err) {
    next(err);
  }
}

async function createCategory(req, res, next) {
  try {
    const data = req.body;
    const slug = data.slug ? slugify(data.slug) : slugify(data.name);
    const category = await prisma.category.create({
      data: {
        name: data.name,
        slug,
        description: data.description || null,
        imageUrl: data.imageUrl || null,
        parentId: data.parentId || null,
        displayOrder: data.displayOrder ?? 0,
        isActive: data.isActive !== false,
      },
    });
    await logAdminActivity({
      userId: req.user.id,
      action: 'CREATE_CATEGORY',
      entityType: 'CATEGORY',
      entityId: category.id,
      details: { name: category.name },
      req,
    });
    res.status(201).json({ message: 'Category created.', category });
  } catch (err) {
    next(err);
  }
}

async function updateCategory(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const data = req.body;
    if (data.parentId === id) {
      return res.status(400).json({ message: 'A category cannot be its own parent.' });
    }
    const category = await prisma.category.update({
      where: { id },
      data: {
        name: data.name,
        slug: data.slug ? slugify(data.slug) : undefined,
        description: data.description || null,
        imageUrl: data.imageUrl || null,
        parentId: data.parentId || null,
        displayOrder: data.displayOrder ?? 0,
        isActive: data.isActive !== false,
      },
    });
    await logAdminActivity({
      userId: req.user.id,
      action: 'UPDATE_CATEGORY',
      entityType: 'CATEGORY',
      entityId: id,
      details: { name: category.name },
      req,
    });
    res.json({ message: 'Category updated.', category });
  } catch (err) {
    next(err);
  }
}

async function deleteCategory(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const count = await prisma.product.count({ where: { categoryId: id } });
    if (count > 0) {
      return res.status(400).json({
        message: `Cannot delete category with ${count} assigned products. Reassign products first.`,
      });
    }
    const category = await prisma.category.delete({ where: { id } });
    await logAdminActivity({
      userId: req.user.id,
      action: 'DELETE_CATEGORY',
      entityType: 'CATEGORY',
      entityId: id,
      details: { name: category.name },
      req,
    });
    res.json({ message: 'Category deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { listCategories, getCategoryBySlug, createCategory, updateCategory, deleteCategory };
