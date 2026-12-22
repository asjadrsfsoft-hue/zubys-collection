export function formatPKR(amount) {
  const num = Number(amount || 0);
  return `PKR ${Math.round(num).toLocaleString('en-PK')}`;
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const PAKISTAN_PROVINCES = [
  'Punjab',
  'Sindh',
  'Khyber Pakhtunkhwa',
  'Islamabad Capital Territory',
  'Balochistan',
  'Azad Jammu & Kashmir',
  'Gilgit-Baltistan',
];

export const ORDER_STATUS_META = {
  PENDING: { label: 'Pending', color: 'bg-amber-50 text-amber-800 border-amber-200' },
  CONFIRMED: { label: 'Confirmed', color: 'bg-sky-50 text-sky-800 border-sky-200' },
  PROCESSING: { label: 'Processing', color: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  SHIPPED: { label: 'Shipped', color: 'bg-purple-50 text-purple-800 border-purple-200' },
  DELIVERED: { label: 'Delivered', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  CANCELLED: { label: 'Cancelled', color: 'bg-rose-50 text-rose-800 border-rose-200' },
  RETURNED: { label: 'Returned', color: 'bg-neutral-100 text-neutral-700 border-neutral-300' },
};

export const PAYMENT_STATUS_META = {
  PENDING: { label: 'Pending', color: 'bg-amber-50 text-amber-800' },
  PAID: { label: 'Paid', color: 'bg-emerald-50 text-emerald-800' },
  FAILED: { label: 'Failed', color: 'bg-rose-50 text-rose-800' },
  REFUNDED: { label: 'Refunded', color: 'bg-neutral-100 text-neutral-700' },
};

export function getRecentlyViewed() {
  try {
    return JSON.parse(localStorage.getItem('zubys_recently_viewed') || '[]');
  } catch {
    return [];
  }
}

export function pushRecentlyViewed(product) {
  if (!product?.slug) return;
  try {
    const existing = getRecentlyViewed().filter((p) => p.slug !== product.slug);
    const slim = {
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      salePrice: product.salePrice,
      discountPercent: product.discountPercent,
      featuredImage: product.featuredImage,
      brand: product.brand ? { name: product.brand.name, slug: product.brand.slug } : null,
      inStock: product.inStock,
    };
    localStorage.setItem('zubys_recently_viewed', JSON.stringify([slim, ...existing].slice(0, 8)));
  } catch {
    // ignore storage errors
  }
}
