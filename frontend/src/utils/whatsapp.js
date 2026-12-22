import { formatPKR } from './format';

export function normalizeWhatsAppDigits(raw) {
  let d = String(raw || '').replace(/[^\d]/g, '');
  if (!d) return '';
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('03') && d.length === 11) d = '92' + d.slice(1);
  else if (d.startsWith('3') && d.length === 10) d = '92' + d;
  return d;
}

export function getCompanyWhatsAppDigits(settings = {}) {
  return normalizeWhatsAppDigits(settings.whatsapp_company_number || settings.store_whatsapp || '');
}

export function buildWhatsAppUrl(phoneDigits, message) {
  const clean = normalizeWhatsAppDigits(phoneDigits);
  const encoded = encodeURIComponent(message || '');
  if (!clean) return `https://wa.me/?text=${encoded}`;
  return `https://wa.me/${clean}?text=${encoded}`;
}

export function buildProductWhatsAppMessage({ product, variant = null, quantity = 1 }) {
  const hasSale = product.salePrice && product.salePrice > 0 && product.salePrice < product.price;
  const unitPrice = (hasSale ? product.salePrice : product.price) + (variant?.priceModifier || 0);
  const productUrl = `${window.location.origin}/product/${product.slug}`;

  const lines = [
    `Assalam-o-Alaikum Zuby's Collection!`,
    `I am interested in this product:`,
    ``,
    `*Product:* ${product.name}`,
    product.brand?.name ? `*Brand:* ${product.brand.name}` : null,
    `*SKU:* ${variant?.sku || product.sku}`,
    variant?.size ? `*Size:* ${variant.size}` : null,
    variant?.color ? `*Color:* ${variant.color}` : null,
    `*Quantity:* ${quantity}`,
    `*Price:* ${formatPKR(unitPrice)}${hasSale ? ` (Was ${formatPKR(product.price)})` : ''}`,
    `*Link:* ${productUrl}`,
    ``,
    `Please confirm availability & delivery details.`,
  ].filter((l) => l !== null);

  return lines.join('\n');
}

export function buildOrderWhatsAppMessage(order) {
  const lines = [
    `Assalam-o-Alaikum Zuby's Collection!`,
    `I just placed an order on your website:`,
    ``,
    `*Order #:* ${order.orderNumber}`,
    `*Name:* ${order.customerName}`,
    `*City:* ${order.city}, ${order.province}`,
    `*Payment:* ${order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Bank Transfer'}`,
    `*Total:* ${formatPKR(order.grandTotal)}`,
    ``,
    `Please confirm my order.`,
  ];
  return lines.join('\n');
}
