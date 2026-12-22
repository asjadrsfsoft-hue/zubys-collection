const { prisma } = require('../config/db');
const { formatProduct } = require('./productController');
const { getCached, setCached } = require('../utils/cache');

const PRIVATE_SETTING_PREFIXES = [
  'smtp_',
  'whatsapp_meta_',
  'whatsapp_twilio_',
  'whatsapp_webhook_',
  'whatsapp_provider',
  'whatsapp_enabled',
];

function isPrivateSettingKey(key) {
  const k = String(key || '');
  return PRIVATE_SETTING_PREFIXES.some((p) => k.startsWith(p));
}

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

async function getBootstrap(_req, res, next) {
  try {
    const cached = getCached('store:bootstrap');
    if (cached) {
      return res.json(cached);
    }

    const [settingRows, categories, brands, banners, homeSectionsRaw, pages, productsRaw] =
      await Promise.all([
        prisma.setting.findMany({ select: { key: true, value: true } }),
        prisma.category.findMany({
          where: { isActive: true },
          include: {
            children: {
              where: { isActive: true },
              orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
            },
            _count: { select: { products: { where: { isPublished: true } } } },
          },
          orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
        }),
        prisma.brand.findMany({
          where: { isActive: true },
          include: {
            _count: { select: { products: { where: { isPublished: true } } } },
          },
          orderBy: [{ isFeatured: 'desc' }, { name: 'asc' }],
        }),
        prisma.banner.findMany({
          where: { isActive: true },
          orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
        }),
        prisma.pageSection.findMany({
          where: { pageSlug: 'home', isActive: true },
          orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
        }),
        prisma.cmsPage.findMany({
          where: { isPublished: true },
          select: {
            id: true,
            slug: true,
            title: true,
            subtitle: true,
            isSystemPage: true,
            showInHeader: true,
            showInFooter: true,
            isPublished: true,
          },
          orderBy: [{ isSystemPage: 'desc' }, { title: 'asc' }],
        }),
        prisma.product.findMany({
          where: { isPublished: true },
          select: {
            id: true,
            name: true,
            slug: true,
            sku: true,
            brandId: true,
            categoryId: true,
            subcategoryId: true,
            shortDescription: true,
            price: true,
            salePrice: true,
            discountPercent: true,
            stockQuantity: true,
            isBestseller: true,
            isFeatured: true,
            isNewArrival: true,
            isPublished: true,
            createdAt: true,
            brand: { select: { id: true, name: true, slug: true } },
            category: { select: { id: true, name: true, slug: true, parentId: true } },
            subcategory: { select: { id: true, name: true, slug: true } },
            images: {
              select: { id: true, url: true, altText: true, isFeatured: true, displayOrder: true },
              orderBy: [{ isFeatured: 'desc' }, { displayOrder: 'asc' }],
            },
            variants: {
              where: { isActive: true },
              select: {
                id: true,
                size: true,
                color: true,
                colorHex: true,
                sku: true,
                stockQuantity: true,
                priceModifier: true,
                isActive: true,
              },
              orderBy: { id: 'asc' },
            },
          },
          orderBy: [{ isNewArrival: 'desc' }, { createdAt: 'desc' }],
          take: 48,
        }),
      ]);

    const settings = Object.fromEntries(
      settingRows.filter((r) => !isPrivateSettingKey(r.key)).map((r) => [r.key, r.value])
    );

    const payload = {
      settings,
      categories,
      brands,
      banners,
      homeSections: homeSectionsRaw.map(parseSection),
      pages,
      products: productsRaw.map(formatProduct),
    };

    setCached('store:bootstrap', payload, 30000);
    res.json(payload);
  } catch (err) {
    next(err);
  }
}

module.exports = { getBootstrap };
