const { prisma } = require('../config/db');
const { formatProduct } = require('./productController');

async function getWishlist(req, res, next) {
  try {
    const wishlist = await prisma.wishlist.findUnique({
      where: { userId: req.user.id },
      include: {
        items: {
          include: {
            product: {
              include: {
                brand: true,
                category: true,
                images: { orderBy: [{ isFeatured: 'desc' }, { displayOrder: 'asc' }] },
                variants: true,
                reviews: { where: { status: 'APPROVED' }, select: { rating: true, status: true } },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    const products = (wishlist?.items || []).map((i) => formatProduct(i.product));
    res.json({ items: products });
  } catch (err) {
    next(err);
  }
}

async function toggleWishlist(req, res, next) {
  try {
    const productId = parseInt(req.body.productId, 10);
    if (Number.isNaN(productId)) return res.status(400).json({ message: 'Invalid product ID.' });

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) return res.status(404).json({ message: 'Product not found.' });

    let wishlist = await prisma.wishlist.findUnique({ where: { userId: req.user.id } });
    if (!wishlist) {
      wishlist = await prisma.wishlist.create({ data: { userId: req.user.id } });
    }

    const existing = await prisma.wishlistItem.findUnique({
      where: { wishlistId_productId: { wishlistId: wishlist.id, productId } },
    });

    let added = false;
    if (existing) {
      await prisma.wishlistItem.delete({ where: { id: existing.id } });
    } else {
      await prisma.wishlistItem.create({ data: { wishlistId: wishlist.id, productId } });
      added = true;
    }

    res.json({
      added,
      message: added ? 'Saved to your wishlist.' : 'Removed from your wishlist.',
    });
  } catch (err) {
    next(err);
  }
}

async function removeFromWishlist(req, res, next) {
  try {
    const productId = parseInt(req.params.productId, 10);
    const wishlist = await prisma.wishlist.findUnique({ where: { userId: req.user.id } });
    if (wishlist) {
      await prisma.wishlistItem.deleteMany({
        where: { wishlistId: wishlist.id, productId },
      });
    }
    res.json({ message: 'Removed from wishlist.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getWishlist, toggleWishlist, removeFromWishlist };
