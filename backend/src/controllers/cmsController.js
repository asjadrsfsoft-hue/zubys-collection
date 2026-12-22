const { prisma } = require('../config/db');
const { slugify } = require('../utils/slug');
const { logAdminActivity } = require('../utils/activityLog');

function parseSection(s) {
  let content = {};
  if (s.content) {
    try {
      content = typeof s.content === 'string' ? JSON.parse(s.content) : s.content;
    } catch {
      content = {};
    }
  }
  return { ...s, content };
}

// ==================== PAGE SECTIONS ====================

async function listSections(req, res, next) {
  try {
    const pageSlug = String(req.query.page || 'home').trim().toLowerCase();
    const includeInactive =
      req.query.includeInactive === 'true' &&
      req.user &&
      ['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(req.user.role?.name);

    const where = { pageSlug };
    if (!includeInactive) where.isActive = true;

    const sections = await prisma.pageSection.findMany({
      where,
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
    });
    res.json({ sections: sections.map(parseSection) });
  } catch (err) {
    next(err);
  }
}

async function createSection(req, res, next) {
  try {
    const d = req.body;
    const pageSlug = slugify(d.pageSlug || 'home') || 'home';
    const maxOrder = await prisma.pageSection.aggregate({
      where: { pageSlug },
      _max: { displayOrder: true },
    });
    const nextOrder = d.displayOrder !== undefined ? d.displayOrder : (maxOrder._max.displayOrder ?? 0) + 1;

    const section = await prisma.pageSection.create({
      data: {
        pageSlug,
        sectionType: d.sectionType,
        title: d.title,
        subtitle: d.subtitle || null,
        content: typeof d.content === 'string' ? d.content : JSON.stringify(d.content || {}),
        displayOrder: nextOrder,
        isActive: d.isActive !== false,
      },
    });

    await logAdminActivity({
      userId: req.user.id,
      action: 'CREATE_SECTION',
      entityType: 'PAGE_SECTION',
      entityId: section.id,
      details: { pageSlug, sectionType: section.sectionType, title: section.title },
      req,
    });

    res.status(201).json({ message: 'Section added successfully.', section: parseSection(section) });
  } catch (err) {
    next(err);
  }
}

async function updateSection(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const d = req.body;
    const section = await prisma.pageSection.update({
      where: { id },
      data: {
        pageSlug: d.pageSlug ? slugify(d.pageSlug) : undefined,
        sectionType: d.sectionType,
        title: d.title,
        subtitle: d.subtitle !== undefined ? d.subtitle : undefined,
        content:
          d.content !== undefined
            ? typeof d.content === 'string'
              ? d.content
              : JSON.stringify(d.content)
            : undefined,
        displayOrder: d.displayOrder !== undefined ? d.displayOrder : undefined,
        isActive: d.isActive !== undefined ? Boolean(d.isActive) : undefined,
      },
    });

    await logAdminActivity({
      userId: req.user.id,
      action: 'UPDATE_SECTION',
      entityType: 'PAGE_SECTION',
      entityId: id,
      details: { title: section.title, isActive: section.isActive },
      req,
    });

    res.json({ message: 'Section updated successfully.', section: parseSection(section) });
  } catch (err) {
    next(err);
  }
}

async function reorderSections(req, res, next) {
  try {
    const { orderedIds } = req.body;
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return res.status(400).json({ message: 'orderedIds array is required.' });
    }
    await prisma.$transaction(
      orderedIds.map((id, index) =>
        prisma.pageSection.update({
          where: { id: Number(id) },
          data: { displayOrder: index + 1 },
        })
      )
    );
    await logAdminActivity({
      userId: req.user.id,
      action: 'REORDER_SECTIONS',
      entityType: 'PAGE_SECTION',
      details: { count: orderedIds.length },
      req,
    });
    res.json({ message: 'Section order updated.' });
  } catch (err) {
    next(err);
  }
}

async function deleteSection(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const deleted = await prisma.pageSection.delete({ where: { id } });
    await logAdminActivity({
      userId: req.user.id,
      action: 'DELETE_SECTION',
      entityType: 'PAGE_SECTION',
      entityId: id,
      details: { title: deleted.title },
      req,
    });
    res.json({ message: 'Section deleted.' });
  } catch (err) {
    next(err);
  }
}

// ==================== CMS PAGES ====================

async function listPages(req, res, next) {
  try {
    const includeUnpublished =
      req.query.includeUnpublished === 'true' &&
      req.user &&
      ['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(req.user.role?.name);

    const where = includeUnpublished ? {} : { isPublished: true };
    const pages = await prisma.cmsPage.findMany({
      where,
      orderBy: [{ isSystemPage: 'desc' }, { title: 'asc' }],
    });
    res.json({ pages });
  } catch (err) {
    next(err);
  }
}

async function getPageBySlug(req, res, next) {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const isAdmin = req.user && ['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(req.user.role?.name);
    const page = await prisma.cmsPage.findUnique({ where: { slug } });
    if (!page || (!page.isPublished && !isAdmin)) {
      return res.status(404).json({ message: 'Page not found.' });
    }
    const sections = await prisma.pageSection.findMany({
      where: { pageSlug: slug, ...(isAdmin ? {} : { isActive: true }) },
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
    });
    res.json({ page, sections: sections.map(parseSection) });
  } catch (err) {
    next(err);
  }
}

async function createPage(req, res, next) {
  try {
    const d = req.body;
    const slug = slugify(d.slug || d.title);
    if (!slug) return res.status(400).json({ message: 'Valid page slug is required.' });

    const page = await prisma.cmsPage.create({
      data: {
        slug,
        title: d.title,
        subtitle: d.subtitle || null,
        heroImage: d.heroImage || null,
        body: d.body || '',
        seoTitle: d.seoTitle || d.title,
        seoDescription: d.seoDescription || d.subtitle || null,
        isPublished: d.isPublished !== false,
        isSystemPage: false,
        showInHeader: Boolean(d.showInHeader),
        showInFooter: Boolean(d.showInFooter),
      },
    });

    await logAdminActivity({
      userId: req.user.id,
      action: 'CREATE_PAGE',
      entityType: 'CMS_PAGE',
      entityId: page.id,
      details: { slug: page.slug, title: page.title },
      req,
    });

    res.status(201).json({ message: 'Page created successfully.', page });
  } catch (err) {
    next(err);
  }
}

async function updatePage(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = await prisma.cmsPage.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: 'Page not found.' });

    const d = req.body;
    const page = await prisma.cmsPage.update({
      where: { id },
      data: {
        slug: existing.isSystemPage ? existing.slug : d.slug ? slugify(d.slug) : existing.slug,
        title: d.title,
        subtitle: d.subtitle !== undefined ? d.subtitle : existing.subtitle,
        heroImage: d.heroImage !== undefined ? d.heroImage : existing.heroImage,
        body: d.body !== undefined ? d.body : existing.body,
        seoTitle: d.seoTitle !== undefined ? d.seoTitle : existing.seoTitle,
        seoDescription: d.seoDescription !== undefined ? d.seoDescription : existing.seoDescription,
        isPublished: d.isPublished !== undefined ? Boolean(d.isPublished) : existing.isPublished,
        showInHeader: d.showInHeader !== undefined ? Boolean(d.showInHeader) : existing.showInHeader,
        showInFooter: d.showInFooter !== undefined ? Boolean(d.showInFooter) : existing.showInFooter,
      },
    });

    await logAdminActivity({
      userId: req.user.id,
      action: 'UPDATE_PAGE',
      entityType: 'CMS_PAGE',
      entityId: id,
      details: { slug: page.slug, title: page.title },
      req,
    });

    res.json({ message: 'Page updated successfully.', page });
  } catch (err) {
    next(err);
  }
}

async function deletePage(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = await prisma.cmsPage.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: 'Page not found.' });
    if (existing.isSystemPage) {
      return res.status(400).json({ message: 'Core system pages cannot be deleted, but you can edit all of their content.' });
    }
    await prisma.$transaction([
      prisma.pageSection.deleteMany({ where: { pageSlug: existing.slug } }),
      prisma.cmsPage.delete({ where: { id } }),
    ]);
    await logAdminActivity({
      userId: req.user.id,
      action: 'DELETE_PAGE',
      entityType: 'CMS_PAGE',
      entityId: id,
      details: { slug: existing.slug },
      req,
    });
    res.json({ message: 'Custom page deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listSections,
  createSection,
  updateSection,
  reorderSections,
  deleteSection,
  listPages,
  getPageBySlug,
  createPage,
  updatePage,
  deletePage,
};
