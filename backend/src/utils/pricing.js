const { prisma } = require('../config/db');

async function getShippingConfig() {
  const rows = await prisma.setting.findMany({
    where: { key: { in: ['shipping_charges', 'free_shipping_threshold'] } },
  });
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    shippingCharges: parseFloat(map.shipping_charges ?? '250') || 0,
    freeShippingThreshold: parseFloat(map.free_shipping_threshold ?? '5000') || 0,
  };
}

function getEffectiveUnitPrice(product, variant) {
  const base = product.salePrice && product.salePrice > 0 && product.salePrice < product.price
    ? product.salePrice
    : product.price;
  const modifier = variant?.priceModifier ? Number(variant.priceModifier) : 0;
  return Math.max(0, Math.round(base + modifier));
}

async function evaluateCoupon(couponCode, subtotal) {
  if (!couponCode) return { coupon: null, discountAmount: 0, error: null };
  const code = String(couponCode).trim().toUpperCase();
  const coupon = await prisma.coupon.findUnique({ where: { code } });
  if (!coupon || !coupon.isActive) {
    return { coupon: null, discountAmount: 0, error: 'Coupon code is invalid or inactive.' };
  }
  const now = new Date();
  if (coupon.startsAt && now < coupon.startsAt) {
    return { coupon: null, discountAmount: 0, error: 'This coupon is not active yet.' };
  }
  if (coupon.expiresAt && now > coupon.expiresAt) {
    return { coupon: null, discountAmount: 0, error: 'This coupon has expired.' };
  }
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return { coupon: null, discountAmount: 0, error: 'This coupon has reached its usage limit.' };
  }
  if (subtotal < coupon.minOrderAmount) {
    return {
      coupon: null,
      discountAmount: 0,
      error: `Minimum order of PKR ${coupon.minOrderAmount.toLocaleString()} required for this coupon.`,
    };
  }

  let discount = 0;
  if (coupon.discountType === 'PERCENTAGE') {
    discount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscount && discount > coupon.maxDiscount) {
      discount = Math.round(coupon.maxDiscount);
    }
  } else {
    discount = Math.round(coupon.discountValue);
  }
  discount = Math.min(discount, subtotal);
  return { coupon, discountAmount: discount, error: null };
}

async function calculateCartTotals(items, couponCode = null) {
  let subtotal = 0;
  const detailedItems = items.map((item) => {
    const unitPrice = getEffectiveUnitPrice(item.product, item.variant);
    const lineTotal = unitPrice * item.quantity;
    subtotal += lineTotal;
    const featuredImage = item.product.images?.find((img) => img.isFeatured) || item.product.images?.[0];
    const availableStock = item.variant ? item.variant.stockQuantity : item.product.stockQuantity;
    return {
      id: item.id,
      productId: item.productId,
      variantId: item.variantId,
      quantity: item.quantity,
      unitPrice,
      lineTotal,
      availableStock,
      product: {
        id: item.product.id,
        name: item.product.name,
        slug: item.product.slug,
        sku: item.product.sku,
        price: item.product.price,
        salePrice: item.product.salePrice,
        discountPercent: item.product.discountPercent,
        brandName: item.product.brand?.name || "Zuby's Collection",
        imageUrl: featuredImage?.url || null,
      },
      variant: item.variant
        ? {
            id: item.variant.id,
            size: item.variant.size,
            color: item.variant.color,
            colorHex: item.variant.colorHex,
            sku: item.variant.sku,
            stockQuantity: item.variant.stockQuantity,
          }
        : null,
    };
  });

  const { shippingCharges, freeShippingThreshold } = await getShippingConfig();
  const { coupon, discountAmount, error: couponError } = couponCode
    ? await evaluateCoupon(couponCode, subtotal)
    : { coupon: null, discountAmount: 0, error: null };

  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const shippingCost =
    subtotal === 0
      ? 0
      : freeShippingThreshold > 0 && afterDiscount >= freeShippingThreshold
        ? 0
        : shippingCharges;
  const grandTotal = afterDiscount + shippingCost;

  return {
    items: detailedItems,
    itemCount: detailedItems.reduce((sum, i) => sum + i.quantity, 0),
    subtotal,
    discountAmount,
    shippingCost,
    freeShippingThreshold,
    grandTotal,
    coupon: coupon
      ? {
          id: coupon.id,
          code: coupon.code,
          discountType: coupon.discountType,
          discountValue: coupon.discountValue,
        }
      : null,
    couponError,
  };
}

module.exports = { getShippingConfig, getEffectiveUnitPrice, evaluateCoupon, calculateCartTotals };
