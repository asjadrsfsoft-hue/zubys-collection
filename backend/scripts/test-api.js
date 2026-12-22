#!/usr/bin/env node
/**
 * End-to-end automated API & SQLite integration test suite for Zuby's Collection.
 * Uses an ephemeral port and cleans up its temporary test records after verifying every flow.
 */
process.env.NODE_ENV = 'test';
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const assert = require('assert');
const http = require('http');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const { prisma, initDatabasePragmas } = require('../src/config/db');

let baseUrl = '';
const passed = [];
const failed = [];

async function req(method, path, { body, cookie, headers = {} } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  const nextCookie = setCookies.map((c) => c.split(';')[0]).join('; ');
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();
  return { status: res.status, data, cookie: nextCookie || cookie };
}

async function test(name, fn) {
  try {
    await fn();
    passed.push(name);
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed.push({ name, error: err.message });
    console.error(`  FAIL  ${name}: ${err.message}`);
  }
}

async function run() {
  await initDatabasePragmas();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
  console.log(`\nRunning Zuby's Collection API tests against ${baseUrl}\n`);

  const suffix = Date.now();
  const testCustomerEmail = `customer.${suffix}@test.local`;
  const testAdminEmail = `admin.${suffix}@test.local`;
  const testNewsletterEmail = `sub.${suffix}@test.local`;
  const testPassword = `TestPass!${suffix}`;

  let customerCookie = '';
  let adminCookie = '';
  let sampleProduct = null;
  let sampleVariant = null;
  let createdOrder = null;
  let createdProductId = null;
  let createdCategoryId = null;
  let createdBrandId = null;
  let createdCouponId = null;
  let createdBannerId = null;
  let createdReviewId = null;
  let tempAdminId = null;
  let tempCustomerId = null;

  try {
    // Prepare a temporary admin user for admin CRUD verification (cleaned up in finally)
    const adminRole = await prisma.role.upsert({
      where: { name: 'SUPER_ADMIN' },
      update: {},
      create: { name: 'SUPER_ADMIN', description: 'Super Admin' },
    });
    const tempAdmin = await prisma.user.create({
      data: {
        fullName: 'Integration Test Admin',
        email: testAdminEmail,
        passwordHash: await bcrypt.hash(testPassword, 10),
        roleId: adminRole.id,
        isActive: true,
        emailVerified: true,
      },
    });
    tempAdminId = tempAdmin.id;

    await test('Health endpoint returns ok', async () => {
      const res = await req('GET', '/api/health');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.status, 'ok');
    });

    await test('SEO sitemap.xml and robots.txt are generated dynamically', async () => {
      const sm = await req('GET', '/sitemap.xml');
      assert.strictEqual(sm.status, 200);
      assert.ok(String(sm.data).includes('<urlset'));
      const rb = await req('GET', '/robots.txt');
      assert.strictEqual(rb.status, 200);
      assert.ok(String(rb.data).includes('Disallow: /admin'));
    });

    await test('Public catalog returns seeded products, categories, brands, banners, and settings', async () => {
      const [p, c, b, bn, st] = await Promise.all([
        req('GET', '/api/products?limit=20'),
        req('GET', '/api/categories'),
        req('GET', '/api/brands'),
        req('GET', '/api/banners'),
        req('GET', '/api/settings/public'),
      ]);
      assert.strictEqual(p.status, 200);
      assert.ok(p.data.products.length >= 11);
      assert.ok(c.data.categories.length >= 7);
      assert.ok(b.data.brands.length >= 13);
      assert.ok(bn.data.banners.length >= 3);
      assert.ok(st.data.settings.store_name);
      sampleProduct = p.data.products[0];
      sampleVariant = sampleProduct.variants[0];
    });

    await test('Product detail by slug returns variants and related products', async () => {
      const res = await req('GET', `/api/products/slug/${sampleProduct.slug}`);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.product.id, sampleProduct.id);
      assert.ok(Array.isArray(res.data.relatedProducts));
    });

    await test('Customer registration, /me, profile update, and address CRUD', async () => {
      const reg = await req('POST', '/api/auth/register', {
        body: { fullName: 'Ayesha Khan', email: testCustomerEmail, phone: '0300-1234567', password: testPassword },
      });
      assert.strictEqual(reg.status, 201);
      assert.ok(!reg.data.user.passwordHash);
      customerCookie = reg.cookie;
      tempCustomerId = reg.data.user.id;

      const me = await req('GET', '/api/auth/me', { cookie: customerCookie });
      assert.strictEqual(me.status, 200);
      assert.strictEqual(me.data.user.email, testCustomerEmail);

      const addr = await req('POST', '/api/users/addresses', {
        cookie: customerCookie,
        body: {
          label: 'Home',
          fullName: 'Ayesha Khan',
          phone: '0300-1234567',
          addressLine1: 'House 12, Street 4, F-7/2',
          city: 'Islamabad',
          province: 'Islamabad Capital Territory',
          postalCode: '44000',
          isDefault: true,
        },
      });
      assert.strictEqual(addr.status, 201);
    });

    await test('RBAC blocks customer from accessing Admin routes (403)', async () => {
      const res = await req('GET', '/api/admin/dashboard', { cookie: customerCookie });
      assert.strictEqual(res.status, 403);
    });

    await test('Wishlist toggle adds and retrieves saved product', async () => {
      const t = await req('POST', '/api/wishlist/toggle', {
        cookie: customerCookie,
        body: { productId: sampleProduct.id },
      });
      assert.strictEqual(t.status, 200);
      assert.strictEqual(t.data.added, true);
      const list = await req('GET', '/api/wishlist', { cookie: customerCookie });
      assert.ok(list.data.items.some((i) => i.id === sampleProduct.id));
    });

    await test('Cart add, coupon application, and transaction-safe COD checkout with stock decrement', async () => {
      const beforeVariant = await prisma.productVariant.findUnique({ where: { id: sampleVariant.id } });
      const addRes = await req('POST', '/api/cart/items', {
        cookie: customerCookie,
        body: { productId: sampleProduct.id, variantId: sampleVariant.id, quantity: 2 },
      });
      assert.strictEqual(addRes.status, 201);
      assert.strictEqual(addRes.data.cart.itemCount, 2);

      const coupRes = await req('POST', '/api/cart/coupon', {
        cookie: customerCookie,
        body: { code: 'WELCOME10' },
      });
      assert.strictEqual(coupRes.status, 200);
      assert.ok(coupRes.data.cart.discountAmount > 0);

      const ordRes = await req('POST', '/api/orders', {
        cookie: customerCookie,
        body: {
          customerName: 'Ayesha Khan',
          customerEmail: testCustomerEmail,
          customerPhone: '0300-1234567',
          shippingAddress: 'House 12, Street 4, F-7/2',
          city: 'Islamabad',
          province: 'Islamabad Capital Territory',
          paymentMethod: 'COD',
        },
      });
      assert.strictEqual(ordRes.status, 201);
      createdOrder = ordRes.data.order;
      assert.strictEqual(createdOrder.paymentStatus, 'PENDING');
      assert.ok(createdOrder.orderNumber.startsWith('ZC-'));

      const afterVariant = await prisma.productVariant.findUnique({ where: { id: sampleVariant.id } });
      assert.strictEqual(afterVariant.stockQuantity, beforeVariant.stockQuantity - 2);
    });

    await test('Order tracking and customer order history', async () => {
      const tr = await req('GET', `/api/orders/track?orderNumber=${encodeURIComponent(createdOrder.orderNumber)}&email=${encodeURIComponent(testCustomerEmail)}`);
      assert.strictEqual(tr.status, 200);
      assert.strictEqual(tr.data.order.orderNumber, createdOrder.orderNumber);

      const my = await req('GET', '/api/orders/my', { cookie: customerCookie });
      assert.strictEqual(my.status, 200);
      assert.ok(my.data.orders.some((o) => o.id === createdOrder.id));
    });

    await test('Newsletter subscription & duplicate prevention', async () => {
      const sub1 = await req('POST', '/api/newsletter/subscribe', { body: { email: testNewsletterEmail } });
      assert.strictEqual(sub1.status, 201);
      const sub2 = await req('POST', '/api/newsletter/subscribe', { body: { email: testNewsletterEmail } });
      assert.strictEqual(sub2.status, 409);
    });

    await test('Customer review submission', async () => {
      const rev = await req('POST', '/api/reviews', {
        cookie: customerCookie,
        body: {
          productId: sampleProduct.id,
          reviewerName: 'Ayesha Khan',
          rating: 5,
          title: 'Beautiful embroidery',
          comment: 'Fabric quality and stitching are genuinely premium.',
        },
      });
      assert.strictEqual(rev.status, 201);
      createdReviewId = rev.data.review.id;
    });

    await test('Admin login & live SQLite dashboard KPIs', async () => {
      const login = await req('POST', '/api/auth/admin/login', {
        body: { email: testAdminEmail, password: testPassword },
      });
      assert.strictEqual(login.status, 200);
      adminCookie = login.cookie;

      const dash = await req('GET', '/api/admin/dashboard', { cookie: adminCookie });
      assert.strictEqual(dash.status, 200);
      assert.ok(dash.data.kpis.totalOrders >= 1);
      assert.ok(dash.data.kpis.totalRevenue > 0);
    });

    await test('Admin CRUD: Product, Category, Brand, Coupon, Banner, Review Moderation, Order Cancel (with stock restore), Backup', async () => {
      // Category CRUD
      const cat = await req('POST', '/api/categories', {
        cookie: adminCookie,
        body: { name: `Test Cat ${suffix}`, description: 'Temp category', displayOrder: 99 },
      });
      assert.strictEqual(cat.status, 201);
      createdCategoryId = cat.data.category.id;

      // Brand CRUD
      const br = await req('POST', '/api/brands', {
        cookie: adminCookie,
        body: { name: `Test Brand ${suffix}`, description: 'Temp brand' },
      });
      assert.strictEqual(br.status, 201);
      createdBrandId = br.data.brand.id;

      // Product CRUD
      const prod = await req('POST', '/api/products', {
        cookie: adminCookie,
        body: {
          name: `Test Kurta ${suffix}`,
          sku: `TEST-${suffix}`,
          brandId: createdBrandId,
          categoryId: createdCategoryId,
          description: 'Test product description for full CRUD validation.',
          price: 5000,
          salePrice: 3500,
          stockQuantity: 10,
          variants: [{ size: 'M', color: 'Ivory', sku: `TEST-${suffix}-M`, stockQuantity: 10 }],
        },
      });
      assert.strictEqual(prod.status, 201);
      createdProductId = prod.data.product.id;

      const prodUpd = await req('PUT', `/api/products/${createdProductId}`, {
        cookie: adminCookie,
        body: {
          name: `Test Kurta Updated ${suffix}`,
          sku: `TEST-${suffix}`,
          brandId: createdBrandId,
          categoryId: createdCategoryId,
          description: 'Updated description for CRUD validation.',
          price: 5000,
          salePrice: 3000,
          stockQuantity: 12,
        },
      });
      assert.strictEqual(prodUpd.status, 200);
      assert.strictEqual(prodUpd.data.product.discountPercent, 40);

      // Coupon CRUD
      const cp = await req('POST', '/api/coupons', {
        cookie: adminCookie,
        body: { code: `T${String(suffix).slice(-5)}`, discountType: 'FIXED', discountValue: 300, minOrderAmount: 1000 },
      });
      assert.strictEqual(cp.status, 201);
      createdCouponId = cp.data.coupon.id;

      // Banner CRUD
      const bn = await req('POST', '/api/banners', {
        cookie: adminCookie,
        body: { title: 'Temp Banner', desktopImage: '/images/campaigns/hero-desktop.webp', position: 'SECONDARY', isActive: false },
      });
      assert.strictEqual(bn.status, 201);
      createdBannerId = bn.data.banner.id;

      // Review approve
      const revUpd = await req('PUT', `/api/admin/reviews/${createdReviewId}`, {
        cookie: adminCookie,
        body: { status: 'APPROVED' },
      });
      assert.strictEqual(revUpd.status, 200);

      // Order update -> CANCELLED restores stock!
      const stockBeforeCancel = (await prisma.productVariant.findUnique({ where: { id: sampleVariant.id } })).stockQuantity;
      const ordUpd = await req('PUT', `/api/admin/orders/${createdOrder.id}`, {
        cookie: adminCookie,
        body: { status: 'CANCELLED', statusNote: 'Test cancellation verifying stock restore' },
      });
      assert.strictEqual(ordUpd.status, 200);
      const stockAfterCancel = (await prisma.productVariant.findUnique({ where: { id: sampleVariant.id } })).stockQuantity;
      assert.strictEqual(stockAfterCancel, stockBeforeCancel + 2);

      // SQLite live backup endpoint
      const bk = await req('POST', '/api/admin/backups', { cookie: adminCookie, body: {} });
      assert.strictEqual(bk.status, 201);
      assert.ok(bk.data.backup.filename.endsWith('.db'));

      // Dynamic Page Sections & Custom CMS Pages CRUD
      const homeSecs = await req('GET', '/api/sections?page=home');
      assert.strictEqual(homeSecs.status, 200);
      assert.ok(homeSecs.data.sections.length >= 5);

      const newSec = await req('POST', '/api/sections', {
        cookie: adminCookie,
        body: {
          pageSlug: 'home',
          sectionType: 'PROMO_BANNER_FULL',
          title: `Eid Flash Promo ${suffix}`,
          subtitle: 'LIMITED TIME',
          content: { description: 'Special festive savings.', ctaText: 'Shop Now', ctaUrl: '/sale' },
          isActive: true,
        },
      });
      assert.strictEqual(newSec.status, 201);
      const secId = newSec.data.section.id;

      const updSec = await req('PUT', `/api/sections/${secId}`, {
        cookie: adminCookie,
        body: {
          pageSlug: 'home',
          sectionType: 'PROMO_BANNER_FULL',
          title: `Eid Flash Promo Updated ${suffix}`,
          isActive: false,
        },
      });
      assert.strictEqual(updSec.status, 200);
      assert.strictEqual(updSec.data.section.isActive, false);

      assert.strictEqual((await req('DELETE', `/api/sections/${secId}`, { cookie: adminCookie })).status, 200);

      const newPg = await req('POST', '/api/pages', {
        cookie: adminCookie,
        body: {
          title: `Size Guide ${suffix}`,
          subtitle: 'Pakistani Pret & Gents Kurta Sizing Chart',
          body: 'Detailed sizing table content.',
          showInFooter: true,
        },
      });
      assert.strictEqual(newPg.status, 201);
      const pgSlug = newPg.data.page.slug;
      const pgId = newPg.data.page.id;
      const fetchedPg = await req('GET', `/api/pages/${pgSlug}`);
      assert.strictEqual(fetchedPg.status, 200);
      assert.strictEqual(fetchedPg.data.page.id, pgId);
      assert.strictEqual((await req('DELETE', `/api/pages/${pgId}`, { cookie: adminCookie })).status, 200);

      // SMTP config security + Forgot Password email logging + Delivery Logs
      const smtpGet = await req('GET', '/api/admin/smtp', { cookie: adminCookie });
      assert.strictEqual(smtpGet.status, 200);
      assert.strictEqual(smtpGet.data.smtp.pass, undefined);

      const pubSettings = await req('GET', '/api/settings/public');
      assert.strictEqual(pubSettings.data.settings.smtp_pass, undefined);

      const fpRes = await req('POST', '/api/auth/forgot-password', { body: { email: testCustomerEmail } });
      assert.strictEqual(fpRes.status, 200);

      const logsRes = await req('GET', `/api/admin/emails?q=${encodeURIComponent(testCustomerEmail)}`, { cookie: adminCookie });
      assert.strictEqual(logsRes.status, 200);
      assert.ok(logsRes.data.logs.some((l) => l.templateType === 'PASSWORD_RESET' && l.toEmail === testCustomerEmail));
      for (const l of logsRes.data.logs) {
        await req('DELETE', `/api/admin/emails/${l.id}`, { cookie: adminCookie });
      }

      // Delete temp CRUD records via API
      assert.strictEqual((await req('DELETE', `/api/products/${createdProductId}`, { cookie: adminCookie })).status, 200);
      createdProductId = null;
      assert.strictEqual((await req('DELETE', `/api/categories/${createdCategoryId}`, { cookie: adminCookie })).status, 200);
      createdCategoryId = null;
      assert.strictEqual((await req('DELETE', `/api/brands/${createdBrandId}`, { cookie: adminCookie })).status, 200);
      createdBrandId = null;
      assert.strictEqual((await req('DELETE', `/api/coupons/${createdCouponId}`, { cookie: adminCookie })).status, 200);
      createdCouponId = null;
      assert.strictEqual((await req('DELETE', `/api/banners/${createdBannerId}`, { cookie: adminCookie })).status, 200);
      createdBannerId = null;
    });
  } finally {
    // Clean up temporary test entities so the database starts completely clean with zero fabricated orders
    if (createdReviewId) await prisma.review.delete({ where: { id: createdReviewId } }).catch(() => {});
    if (createdOrder) await prisma.order.delete({ where: { id: createdOrder.id } }).catch(() => {});
    if (createdProductId) await prisma.product.delete({ where: { id: createdProductId } }).catch(() => {});
    if (createdCategoryId) await prisma.category.delete({ where: { id: createdCategoryId } }).catch(() => {});
    if (createdBrandId) await prisma.brand.delete({ where: { id: createdBrandId } }).catch(() => {});
    if (createdCouponId) await prisma.coupon.delete({ where: { id: createdCouponId } }).catch(() => {});
    if (createdBannerId) await prisma.banner.delete({ where: { id: createdBannerId } }).catch(() => {});
    await prisma.newsletterSubscriber.deleteMany({ where: { email: testNewsletterEmail } }).catch(() => {});
    await prisma.coupon.updateMany({ where: { code: 'WELCOME10' }, data: { usedCount: 0 } }).catch(() => {});
    if (tempCustomerId) await prisma.user.delete({ where: { id: tempCustomerId } }).catch(() => {});
    if (tempAdminId) await prisma.user.delete({ where: { id: tempAdminId } }).catch(() => {});
    await prisma.adminActivityLog.deleteMany({ where: { userId: null, action: { in: ['ADMIN_LOGIN'] } } }).catch(() => {});

    server.close();
    await prisma.$disconnect();
  }

  console.log(`\nSummary: ${passed.length} passed, ${failed.length} failed.`);
  if (failed.length > 0) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
