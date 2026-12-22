const { prisma } = require('../config/db');
const env = require('../config/env');

async function getSitemap(_req, res, next) {
  try {
    const base = env.FRONTEND_URL.replace(/\/$/, '');
    const [products, brands, customPages] = await Promise.all([
      prisma.product.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
      prisma.brand.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
      prisma.cmsPage.findMany({ where: { isPublished: true, isSystemPage: false }, select: { slug: true, updatedAt: true } }),
    ]);

    const staticPaths = [
      '/', '/new-in', '/ladies', '/ladies/pret', '/ladies/unstitched',
      '/gents', '/gents/suits', '/gents/kurtas', '/western', '/sale',
      '/brands', '/shop', '/about', '/contact', '/faqs', '/shipping',
      '/returns', '/privacy-policy', '/terms', '/track-order',
    ];

    const urls = [
      ...staticPaths.map((p) => `<url><loc>${base}${p}</loc><changefreq>weekly</changefreq></url>`),
      ...customPages.map((pg) => `<url><loc>${base}/page/${pg.slug}</loc><lastmod>${pg.updatedAt.toISOString()}</lastmod></url>`),
      ...brands.map((b) => `<url><loc>${base}/brands/${b.slug}</loc><lastmod>${b.updatedAt.toISOString()}</lastmod></url>`),
      ...products.map((p) => `<url><loc>${base}/product/${p.slug}</loc><lastmod>${p.updatedAt.toISOString()}</lastmod></url>`),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
    res.setHeader('Content-Type', 'application/xml');
    res.send(xml);
  } catch (err) {
    next(err);
  }
}

function getRobots(_req, res) {
  const base = env.FRONTEND_URL.replace(/\/$/, '');
  res.setHeader('Content-Type', 'text/plain');
  res.send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /account\nDisallow: /checkout\nSitemap: ${base}/sitemap.xml\n`);
}

module.exports = { getSitemap, getRobots };
