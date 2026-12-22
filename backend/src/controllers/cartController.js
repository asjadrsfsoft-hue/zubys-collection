const crypto = require('crypto');
const { prisma } = require('../config/db');
const { calculateCartTotals } = require('../utils/pricing');

const CART_COOKIE = 'zubys_cart_sid';

async function resolveCart(req, res, createIfMissing = false) {
  if (req.user) {
    let cart = await prisma.cart.findFirst({ where: { userId: req.user.id } });
    if (!cart && createIfMissing) {
      cart = await prisma.cart.create({ data: { userId: req.user.id } });
    }
    return cart;
  }

  let sessionId = req.cookies?.[CART_COOKIE] || req.headers['x-cart-session'];
  if (!sessionId && createIfMissing) {
    sessionId = crypto.randomBytes(16).toString('hex');
    res.cookie(CART_COOKIE, sessionId, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60 * 1000,
      path: '/',
    });
  }
  if (!sessionId) return null;

  let cart = await prisma.cart.findUnique({ where: { sessionId } });
  if (!cart && createIfMissing) {
    cart = await prisma.cart.create({ data: { sessionId } });
  }
  return cart;
}

async function loadCartResponse(cart) {
  if (!cart) {
    return calculateCartTotals([], null);
  }
  const items = await prisma.cartItem.findMany({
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
    orderBy: { createdAt: 'asc' },
  });
  return calculateCartTotals(items, cart.couponCode);
}

async function getCart(req, res, next) {
  try {
    const cart = await resolveCart(req, res, false);
    const summary = await loadCartResponse(cart);
    res.json({ cart: summary });
  } catch (err) {
    next(err);
  }
}

async function addToCart(req, res, next) {
  try {
    const { productId, variantId, quantity } = req.body;
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { variants: { where: { isActive: true } } },
    });
    if (!product || !product.isPublished) {
      return res.status(404).json({ message: 'Product is not available.' });
    }

    let chosenVariant = null;
    if (variantId) {
      chosenVariant = product.variants.find((v) => v.id === variantId);
      if (!chosenVariant) {
        return res.status(400).json({ message: 'Selected size/color variant is unavailable.' });
      }
    } else if (product.variants.length > 0) {
      chosenVariant = product.variants.find((v) => v.stockQuantity > 0) || product.variants[0];
    }

    const availableStock = chosenVariant ? chosenVariant.stockQuantity : product.stockQuantity;
    if (availableStock <= 0) {
      return res.status(400).json({ message: 'This item is currently out of stock.' });
    }

    const cart = await resolveCart(req, res, true);
    const existing = await prisma.cartItem.findFirst({
      where: {
        cartId: cart.id,
        productId,
        variantId: chosenVariant ? chosenVariant.id : null,
      },
    });

    const newQuantity = (existing ? existing.quantity : 0) + quantity;
    if (newQuantity > availableStock) {
      return res.status(400).json({
        message: `Only ${availableStock} unit(s) available in stock for this selection.`,
      });
    }

    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: newQuantity },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId,
          variantId: chosenVariant ? chosenVariant.id : null,
          quantity,
        },
      });
    }

    const summary = await loadCartResponse(cart);
    res.status(201).json({ message: 'Added to bag.', cart: summary });
  } catch (err) {
    next(err);
  }
}

async function updateCartItem(req, res, next) {
  try {
    const itemId = parseInt(req.params.itemId, 10);
    const { quantity } = req.body;
    const cart = await resolveCart(req, res, false);
    if (!cart) return res.status(404).json({ message: 'Cart not found.' });

    const item = await prisma.cartItem.findFirst({
      where: { id: itemId, cartId: cart.id },
      include: { product: true, variant: true },
    });
    if (!item) return res.status(404).json({ message: 'Cart item not found.' });

    if (quantity <= 0) {
      await prisma.cartItem.delete({ where: { id: item.id } });
    } else {
      const availableStock = item.variant ? item.variant.stockQuantity : item.product.stockQuantity;
      if (quantity > availableStock) {
        return res.status(400).json({ message: `Only ${availableStock} unit(s) available in stock.` });
      }
      await prisma.cartItem.update({ where: { id: item.id }, data: { quantity } });
    }

    const summary = await loadCartResponse(cart);
    res.json({ message: 'Cart updated.', cart: summary });
  } catch (err) {
    next(err);
  }
}

async function removeCartItem(req, res, next) {
  try {
    const itemId = parseInt(req.params.itemId, 10);
    const cart = await resolveCart(req, res, false);
    if (!cart) return res.status(404).json({ message: 'Cart not found.' });

    await prisma.cartItem.deleteMany({ where: { id: itemId, cartId: cart.id } });
    const summary = await loadCartResponse(cart);
    res.json({ message: 'Item removed from bag.', cart: summary });
  } catch (err) {
    next(err);
  }
}

async function clearCart(req, res, next) {
  try {
    const cart = await resolveCart(req, res, false);
    if (cart) {
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
      await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
    }
    const summary = await loadCartResponse(null);
    res.json({ message: 'Bag cleared.', cart: summary });
  } catch (err) {
    next(err);
  }
}

async function applyCoupon(req, res, next) {
  try {
    const code = String(req.body.code || '').trim().toUpperCase();
    const cart = await resolveCart(req, res, false);
    if (!cart) return res.status(400).json({ message: 'Your shopping bag is empty.' });

    const items = await prisma.cartItem.findMany({
      where: { cartId: cart.id },
      include: { product: { include: { brand: true, images: true } }, variant: true },
    });
    if (items.length === 0) return res.status(400).json({ message: 'Your shopping bag is empty.' });

    const preview = await calculateCartTotals(items, code);
    if (preview.couponError) {
      return res.status(400).json({ message: preview.couponError });
    }

    await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: code } });
    res.json({ message: `Coupon ${code} applied.`, cart: preview });
  } catch (err) {
    next(err);
  }
}

async function removeCoupon(req, res, next) {
  try {
    const cart = await resolveCart(req, res, false);
    if (cart) {
      await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
    }
    const updatedCart = cart ? { ...cart, couponCode: null } : null;
    const summary = await loadCartResponse(updatedCart);
    res.json({ message: 'Coupon removed.', cart: summary });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  resolveCart,
  loadCartResponse,
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
  applyCoupon,
  removeCoupon,
};
