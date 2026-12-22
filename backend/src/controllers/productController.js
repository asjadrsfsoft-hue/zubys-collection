const { prisma } = require('../config/db');
const { slugify, computeDiscountPercent } = require('../utils/slug');
const { logAdminActivity } = require('../utils/activityLog');
const { processAndSaveImage } = require('../middleware/upload');
const { getCached, setCached } = require('../utils/cache');

async function getCategorySlugLookup() {
  const cached = getCached('meta:categorySlugMap');
  if (cached) return cached;
  const all = await prisma.category.findMany({
    select: { id: true, slug: true, parentId: true },
  });
  const bySlug = new Map();
  const childrenByParent = new Map();
  for (const c of all) {
    bySlug.set(c.slug, c);
    if (c.parentId) {
      const list = childrenByParent.get(c.parentId) || [];
      list.push(c.id);
      childrenByParent.set(c.parentId, list);
    }
  }
  return setCached('meta:categorySlugMap', { bySlug, childrenByParent }, 60000);
}

function formatProduct(p) {
  let specs = null;
  if (p.specifications) {
    try {
      specs = typeof p.specifications === 'string' ? JSON.parse(p.specifications) : p.specifications;
    } catch {
      specs = null;
    }
  }
  const featuredImage = p.images?.find((img) => img.isFeatured) || p.images?.[0] || null;
  const totalVariantStock = p.variants?.length
    ? p.variants.reduce((sum, v) => sum + (v.isActive ? v.stockQuantity : 0), 0)
    : p.stockQuantity;
  const effectiveStock = p.variants?.length ? totalVariantStock : p.stockQuantity;
  const sizes = [...new Set((p.variants || []).filter((v) => v.isActive).map((v) => v.size))];
  const colors = [];
  const seenColor = new Set();
  for (const v of p.variants || []) {
    if (v.isActive && !seenColor.has(v.color)) {
      seenColor.add(v.color);
      colors.push({ name: v.color, hex: v.colorHex || '#252525' });
    }
  }
  const approvedReviews = (p.reviews || []).filter((r) => r.status === 'APPROVED');
  const averageRating = approvedReviews.length
    ? Number((approvedReviews.reduce((s, r) => s + r.rating, 0) / approvedReviews.length).toFixed(1))
    : 0;

  return {
    ...p,
    specifications: specs,
    featuredImage: featuredImage?.url || null,
    effectiveStock,
    inStock: effectiveStock > 0,
    availableSizes: sizes,
    availableColors: colors,
    reviewCount: approvedReviews.length,
    averageRating,
  };
}

async function listProducts(req, res, next) {
  try {
    const {
      q,
      category,
      subcategory,
      brand,
      size,
      color,
      minPrice,
      maxPrice,
      onSale,
      bestseller,
      featured,
      newArrival,
      inStock,
      sort = 'newest',
      page = '1',
      limit = '12',
      includeUnpublished,
    } = req.query;

    const isAdminRequest =
      includeUnpublished === 'true' &&
      req.user &&
      ['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(req.user.role?.name);

    const cacheKey = !isAdminRequest ? `products:list:${req.originalUrl}` : null;
    if (cacheKey) {
      const cached = getCached(cacheKey);
      if (cached) return res.json(cached);
    }

    const where = {};
    if (!isAdminRequest) {
      where.isPublished = true;
    }

    if (q && String(q).trim()) {
      const term = String(q).trim();
      where.OR = [
        { name: { contains: term } },
        { description: { contains: term } },
        { sku: { contains: term } },
        { brand: { name: { contains: term } } },
        { category: { name: { contains: term } } },
      ];
    }

    if (category) {
      const catSlugs = String(category).split(',').map((s) => s.trim()).filter(Boolean);
      const { bySlug, childrenByParent } = await getCategorySlugLookup();
      const ids = [];
      for (const slug of catSlugs) {
        const c = bySlug.get(slug);
        if (c) {
          ids.push(c.id);
          for (const chId of childrenByParent.get(c.id) || []) ids.push(chId);
        }
      }
      if (ids.length > 0) {
        where.AND = [...(where.AND || []), { OR: [{ categoryId: { in: ids } }, { subcategoryId: { in: ids } }] }];
      } else {
        return res.json({ products: [], pagination: { total: 0, page: 1, limit: 12, totalPages: 0 } });
      }
    }

    if (subcategory) {
      const { bySlug } = await getCategorySlugLookup();
      const sub = bySlug.get(String(subcategory));
      if (sub) {
        where.AND = [...(where.AND || []), { OR: [{ subcategoryId: sub.id }, { categoryId: sub.id }] }];
      } else {
        return res.json({ products: [], pagination: { total: 0, page: 1, limit: 12, totalPages: 0 } });
      }
    }

    if (brand) {
      const brandSlugs = String(brand).split(',').map((s) => s.trim()).filter(Boolean);
      where.brand = { slug: { in: brandSlugs } };
    }

    if (onSale === 'true') {
      where.discountPercent = { gt: 0 };
    }
    if (bestseller === 'true') {
      where.isBestseller = true;
    }
    if (featured === 'true') {
      where.isFeatured = true;
    }
    if (newArrival === 'true') {
      where.isNewArrival = true;
    }

    if (size) {
      const sizes = String(size).split(',').map((s) => s.trim()).filter(Boolean);
      where.variants = { some: { size: { in: sizes }, isActive: true } };
    }

    if (color) {
      const colors = String(color).split(',').map((s) => s.trim()).filter(Boolean);
      where.AND = [...(where.AND || []), { variants: { some: { color: { in: colors }, isActive: true } } }];
    }

    if (minPrice || maxPrice) {
      const min = minPrice ? parseFloat(minPrice) : 0;
      const max = maxPrice ? parseFloat(maxPrice) : Number.MAX_SAFE_INTEGER;
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { AND: [{ salePrice: { not: null } }, { salePrice: { gte: min, lte: max } }] },
            { AND: [{ salePrice: null }, { price: { gte: min, lte: max } }] },
          ],
        },
      ];
    }

    if (inStock === 'true') {
      where.stockQuantity = { gt: 0 };
    }

    let orderBy = [{ createdAt: 'desc' }];
    switch (sort) {
      case 'price_asc':
        orderBy = [{ salePrice: 'asc' }, { price: 'asc' }];
        break;
      case 'price_desc':
        orderBy = [{ price: 'desc' }];
        break;
      case 'discount':
        orderBy = [{ discountPercent: 'desc' }, { createdAt: 'desc' }];
        break;
      case 'bestseller':
        orderBy = [{ isBestseller: 'desc' }, { createdAt: 'desc' }];
        break;
      case 'name_asc':
        orderBy = [{ name: 'asc' }];
        break;
      default:
        orderBy = [{ isNewArrival: 'desc' }, { createdAt: 'desc' }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const queryArgs = isAdminRequest
      ? {
          where,
          include: {
            brand: true,
            category: true,
            subcategory: true,
            images: { orderBy: [{ isFeatured: 'desc' }, { displayOrder: 'asc' }] },
            variants: { orderBy: { id: 'asc' } },
          },
          orderBy,
          skip,
          take: limitNum,
        }
      : {
          where,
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
            category: { select: { id: true, name: true, slug: true } },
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
          orderBy,
          skip,
          take: limitNum,
        };

    const [total, rawProducts] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany(queryArgs),
    ]);

    const responsePayload = {
      products: rawProducts.map(formatProduct),
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    };
    if (cacheKey) setCached(cacheKey, responsePayload, 30000);
    res.json(responsePayload);
  } catch (err) {
    next(err);
  }
}

async function getProductBySlug(req, res, next) {
  try {
    const { slug } = req.params;
    const isAdmin = Boolean(req.user && ['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(req.user.role?.name));
    const cacheKey = !isAdmin ? `products:slug:${slug}` : null;
    if (cacheKey) {
      const cached = getCached(cacheKey);
      if (cached) return res.json(cached);
    }

    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        brand: true,
        category: true,
        subcategory: true,
        images: { orderBy: [{ isFeatured: 'desc' }, { displayOrder: 'asc' }] },
        variants: { where: { isActive: true }, orderBy: { id: 'asc' } },
        reviews: {
          where: { status: 'APPROVED' },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!product || (!product.isPublished && !isAdmin)) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const relatedRaw = await prisma.product.findMany({
      where: {
        id: { not: product.id },
        isPublished: true,
        OR: [{ categoryId: product.categoryId }, { brandId: product.brandId }],
      },
      select: {
        id: true,
        name: true,
        slug: true,
        sku: true,
        shortDescription: true,
        price: true,
        salePrice: true,
        discountPercent: true,
        stockQuantity: true,
        isBestseller: true,
        isNewArrival: true,
        brand: { select: { id: true, name: true, slug: true } },
        category: { select: { id: true, name: true, slug: true } },
        images: {
          select: { id: true, url: true, altText: true, isFeatured: true, displayOrder: true },
          orderBy: [{ isFeatured: 'desc' }, { displayOrder: 'asc' }],
        },
        variants: {
          where: { isActive: true },
          select: { id: true, size: true, color: true, colorHex: true, sku: true, stockQuantity: true, isActive: true },
        },
      },
      take: 4,
      orderBy: { isBestseller: 'desc' },
    });

    const payload = {
      product: formatProduct(product),
      relatedProducts: relatedRaw.map(formatProduct),
    };
    if (cacheKey) setCached(cacheKey, payload, 30000);
    res.json(payload);
  } catch (err) {
    next(err);
  }
}

async function getProductById(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ message: 'Invalid product ID.' });
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        brand: true,
        category: true,
        subcategory: true,
        images: { orderBy: [{ isFeatured: 'desc' }, { displayOrder: 'asc' }] },
        variants: { orderBy: { id: 'asc' } },
      },
    });
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    res.json({ product: formatProduct(product) });
  } catch (err) {
    next(err);
  }
}

async function createProduct(req, res, next) {
  try {
    const data = req.body;
    const slug = data.slug ? slugify(data.slug) : `${slugify(data.name)}-${Date.now().toString(36).slice(-4)}`;
    const salePrice = data.salePrice && data.salePrice > 0 && data.salePrice < data.price ? data.salePrice : null;
    const discountPercent = computeDiscountPercent(data.price, salePrice);
    const specsString = data.specifications
      ? (typeof data.specifications === 'string' ? data.specifications : JSON.stringify(data.specifications))
      : null;

    const totalStock = data.variants?.length
      ? data.variants.reduce((sum, v) => sum + (v.stockQuantity || 0), 0)
      : data.stockQuantity;

    const product = await prisma.product.create({
      data: {
        name: data.name,
        slug,
        sku: data.sku.toUpperCase(),
        brandId: data.brandId,
        categoryId: data.categoryId,
        subcategoryId: data.subcategoryId || null,
        shortDescription: data.shortDescription || null,
        description: data.description,
        specifications: specsString,
        price: data.price,
        salePrice,
        discountPercent,
        stockQuantity: totalStock,
        lowStockThreshold: data.lowStockThreshold ?? 5,
        isBestseller: Boolean(data.isBestseller),
        isFeatured: Boolean(data.isFeatured),
        isNewArrival: Boolean(data.isNewArrival),
        isPublished: data.isPublished !== false,
        seoTitle: data.seoTitle || data.name,
        seoDescription: data.seoDescription || data.shortDescription || data.description.slice(0, 155),
        images: data.images?.length
          ? {
              create: data.images.map((img, i) => ({
                url: img.url,
                altText: img.altText || data.name,
                isFeatured: Boolean(img.isFeatured || i === 0),
                displayOrder: img.displayOrder ?? i,
              })),
            }
          : undefined,
        variants: data.variants?.length
          ? {
              create: data.variants.map((v) => ({
                size: v.size,
                color: v.color,
                colorHex: v.colorHex || '#252525',
                sku: v.sku.toUpperCase(),
                stockQuantity: v.stockQuantity ?? 0,
                priceModifier: v.priceModifier ?? 0,
                isActive: v.isActive !== false,
              })),
            }
          : undefined,
      },
      include: { brand: true, category: true, subcategory: true, images: true, variants: true },
    });

    await logAdminActivity({
      userId: req.user.id,
      action: 'CREATE_PRODUCT',
      entityType: 'PRODUCT',
      entityId: product.id,
      details: { name: product.name, sku: product.sku },
      req,
    });

    res.status(201).json({ message: 'Product created successfully.', product: formatProduct(product) });
  } catch (err) {
    next(err);
  }
}

async function updateProduct(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ message: 'Invalid product ID.' });
    const data = req.body;

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: 'Product not found.' });

    const salePrice = data.salePrice && data.salePrice > 0 && data.salePrice < data.price ? data.salePrice : null;
    const discountPercent = computeDiscountPercent(data.price, salePrice);
    const specsString = data.specifications
      ? (typeof data.specifications === 'string' ? data.specifications : JSON.stringify(data.specifications))
      : null;

    const totalStock = data.variants?.length
      ? data.variants.reduce((sum, v) => sum + (v.stockQuantity || 0), 0)
      : data.stockQuantity;

    const updated = await prisma.$transaction(async (tx) => {
      if (Array.isArray(data.images)) {
        await tx.productImage.deleteMany({ where: { productId: id } });
        if (data.images.length > 0) {
          await tx.productImage.createMany({
            data: data.images.map((img, i) => ({
              productId: id,
              url: img.url,
              altText: img.altText || data.name,
              isFeatured: Boolean(img.isFeatured || i === 0),
              displayOrder: img.displayOrder ?? i,
            })),
          });
        }
      }

      if (Array.isArray(data.variants)) {
        const keepIds = data.variants.filter((v) => v.id).map((v) => v.id);
        await tx.productVariant.deleteMany({
          where: { productId: id, id: { notIn: keepIds } },
        });
        for (const v of data.variants) {
          if (v.id) {
            await tx.productVariant.update({
              where: { id: v.id },
              data: {
                size: v.size,
                color: v.color,
                colorHex: v.colorHex || '#252525',
                sku: v.sku.toUpperCase(),
                stockQuantity: v.stockQuantity ?? 0,
                priceModifier: v.priceModifier ?? 0,
                isActive: v.isActive !== false,
              },
            });
          } else {
            await tx.productVariant.create({
              data: {
                productId: id,
                size: v.size,
                color: v.color,
                colorHex: v.colorHex || '#252525',
                sku: v.sku.toUpperCase(),
                stockQuantity: v.stockQuantity ?? 0,
                priceModifier: v.priceModifier ?? 0,
                isActive: v.isActive !== false,
              },
            });
          }
        }
      }

      return tx.product.update({
        where: { id },
        data: {
          name: data.name,
          slug: data.slug ? slugify(data.slug) : existing.slug,
          sku: data.sku.toUpperCase(),
          brandId: data.brandId,
          categoryId: data.categoryId,
          subcategoryId: data.subcategoryId || null,
          shortDescription: data.shortDescription || null,
          description: data.description,
          specifications: specsString,
          price: data.price,
          salePrice,
          discountPercent,
          stockQuantity: totalStock,
          lowStockThreshold: data.lowStockThreshold ?? 5,
          isBestseller: Boolean(data.isBestseller),
          isFeatured: Boolean(data.isFeatured),
          isNewArrival: Boolean(data.isNewArrival),
          isPublished: data.isPublished !== false,
          seoTitle: data.seoTitle || data.name,
          seoDescription: data.seoDescription || data.shortDescription || data.description.slice(0, 155),
        },
        include: { brand: true, category: true, subcategory: true, images: true, variants: true },
      });
    });

    await logAdminActivity({
      userId: req.user.id,
      action: 'UPDATE_PRODUCT',
      entityType: 'PRODUCT',
      entityId: id,
      details: { name: updated.name },
      req,
    });

    res.json({ message: 'Product updated successfully.', product: formatProduct(updated) });
  } catch (err) {
    next(err);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ message: 'Invalid product ID.' });
    const product = await prisma.product.delete({ where: { id } });

    await logAdminActivity({
      userId: req.user.id,
      action: 'DELETE_PRODUCT',
      entityType: 'PRODUCT',
      entityId: id,
      details: { name: product.name, sku: product.sku },
      req,
    });

    res.json({ message: 'Product deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

async function bulkProductAction(req, res, next) {
  try {
    const { ids, action } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: 'No product IDs selected.' });
    }
    const numericIds = ids.map((i) => parseInt(i, 10)).filter((i) => !Number.isNaN(i));

    if (action === 'publish') {
      await prisma.product.updateMany({ where: { id: { in: numericIds } }, data: { isPublished: true } });
    } else if (action === 'unpublish') {
      await prisma.product.updateMany({ where: { id: { in: numericIds } }, data: { isPublished: false } });
    } else if (action === 'delete') {
      await prisma.product.deleteMany({ where: { id: { in: numericIds } } });
    } else {
      return res.status(400).json({ message: 'Unsupported bulk action.' });
    }

    await logAdminActivity({
      userId: req.user.id,
      action: `BULK_${action.toUpperCase()}_PRODUCTS`,
      entityType: 'PRODUCT',
      details: { count: numericIds.length },
      req,
    });

    res.json({ message: `Bulk action '${action}' completed for ${numericIds.length} products.` });
  } catch (err) {
    next(err);
  }
}

async function uploadImages(req, res, next) {
  try {
    const folder = req.body.folder || 'products';
    const files = req.files || (req.file ? [req.file] : []);
    if (!files.length) {
      return res.status(400).json({ message: 'No image files provided.' });
    }
    const urls = [];
    for (const file of files) {
      const url = await processAndSaveImage(file.buffer, folder);
      urls.push(url);
    }
    res.status(201).json({ urls });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listProducts,
  getProductBySlug,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  bulkProductAction,
  uploadImages,
  formatProduct,
};
