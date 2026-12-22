const express = require('express');
const router = express.Router();

const { optionalAuth, requireAuth, requireAdmin } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { authLimiter, checkoutLimiter } = require('../middleware/rateLimit');
const { upload } = require('../middleware/upload');
const schemas = require('../validators/schemas');

const auth = require('../controllers/authController');
const products = require('../controllers/productController');
const categories = require('../controllers/categoryController');
const brands = require('../controllers/brandController');
const cart = require('../controllers/cartController');
const wishlist = require('../controllers/wishlistController');
const orders = require('../controllers/orderController');
const coupons = require('../controllers/couponController');
const reviews = require('../controllers/reviewController');
const banners = require('../controllers/bannerController');
const newsletter = require('../controllers/newsletterController');
const addresses = require('../controllers/addressController');
const admin = require('../controllers/adminController');
const cms = require('../controllers/cmsController');
const email = require('../controllers/emailController');
const contact = require('../controllers/contactController');
const whatsapp = require('../controllers/whatsappController');
const bootstrap = require('../controllers/bootstrapController');

// Health check & single-shot storefront bootstrap
router.get('/health', (_req, res) => res.json({ status: 'ok', service: 'zubys-collection-api', timestamp: new Date().toISOString() }));
router.get('/bootstrap', bootstrap.getBootstrap);

// Auth
router.post('/auth/register', authLimiter, validate(schemas.registerSchema), auth.register);
router.post('/auth/login', authLimiter, validate(schemas.loginSchema), auth.login);
router.post('/auth/admin/login', authLimiter, validate(schemas.loginSchema), auth.adminLogin);
router.get('/auth/admin/setup-status', auth.getAdminSetupStatus);
router.post('/auth/admin/setup', authLimiter, validate(schemas.registerSchema), auth.setupInitialAdmin);
router.post('/auth/logout', auth.logout);
router.get('/auth/me', requireAuth, auth.me);
router.put('/auth/profile', requireAuth, validate(schemas.profileUpdateSchema), auth.updateProfile);
router.put('/auth/password', requireAuth, validate(schemas.passwordChangeSchema), auth.changePassword);
router.post('/auth/forgot-password', authLimiter, validate(schemas.forgotPasswordSchema), auth.forgotPassword);
router.post('/auth/reset-password', authLimiter, validate(schemas.resetPasswordSchema), auth.resetPassword);

// Customer Addresses
router.get('/users/addresses', requireAuth, addresses.listAddresses);
router.post('/users/addresses', requireAuth, validate(schemas.addressSchema), addresses.createAddress);
router.put('/users/addresses/:id', requireAuth, validate(schemas.addressSchema), addresses.updateAddress);
router.delete('/users/addresses/:id', requireAuth, addresses.deleteAddress);

// Products
router.get('/products', optionalAuth, products.listProducts);
router.get('/products/slug/:slug', optionalAuth, products.getProductBySlug);
router.get('/products/:id', requireAuth, requireAdmin, products.getProductById);
router.post('/products', requireAuth, requireAdmin, validate(schemas.productUpsertSchema), products.createProduct);
router.put('/products/:id', requireAuth, requireAdmin, validate(schemas.productUpsertSchema), products.updateProduct);
router.delete('/products/:id', requireAuth, requireAdmin, products.deleteProduct);
router.post('/products/bulk', requireAuth, requireAdmin, products.bulkProductAction);
router.post('/uploads/images', requireAuth, requireAdmin, upload.array('images', 10), products.uploadImages);

// Categories
router.get('/categories', optionalAuth, categories.listCategories);
router.get('/categories/:slug', categories.getCategoryBySlug);
router.post('/categories', requireAuth, requireAdmin, validate(schemas.categoryUpsertSchema), categories.createCategory);
router.put('/categories/:id', requireAuth, requireAdmin, validate(schemas.categoryUpsertSchema), categories.updateCategory);
router.delete('/categories/:id', requireAuth, requireAdmin, categories.deleteCategory);

// Brands
router.get('/brands', optionalAuth, brands.listBrands);
router.get('/brands/:slug', brands.getBrandBySlug);
router.post('/brands', requireAuth, requireAdmin, validate(schemas.brandUpsertSchema), brands.createBrand);
router.put('/brands/:id', requireAuth, requireAdmin, validate(schemas.brandUpsertSchema), brands.updateBrand);
router.delete('/brands/:id', requireAuth, requireAdmin, brands.deleteBrand);

// Cart
router.get('/cart', optionalAuth, cart.getCart);
router.post('/cart/items', optionalAuth, validate(schemas.cartAddSchema), cart.addToCart);
router.put('/cart/items/:itemId', optionalAuth, validate(schemas.cartUpdateSchema), cart.updateCartItem);
router.delete('/cart/items/:itemId', optionalAuth, cart.removeCartItem);
router.delete('/cart', optionalAuth, cart.clearCart);
router.post('/cart/coupon', optionalAuth, cart.applyCoupon);
router.delete('/cart/coupon', optionalAuth, cart.removeCoupon);

// Wishlist
router.get('/wishlist', requireAuth, wishlist.getWishlist);
router.post('/wishlist/toggle', requireAuth, wishlist.toggleWishlist);
router.delete('/wishlist/:productId', requireAuth, wishlist.removeFromWishlist);

// Orders
router.post('/orders', optionalAuth, checkoutLimiter, validate(schemas.checkoutSchema), orders.createOrder);
router.get('/orders/track', optionalAuth, orders.trackOrder);
router.get('/orders/my', requireAuth, orders.getMyOrders);
router.get('/orders/my/:id', requireAuth, orders.getMyOrderById);

// Admin Orders
router.get('/admin/orders', requireAuth, requireAdmin, orders.adminListOrders);
router.get('/admin/orders/export', requireAuth, requireAdmin, orders.adminExportOrdersCsv);
router.get('/admin/orders/:id', requireAuth, requireAdmin, orders.adminGetOrder);
router.put('/admin/orders/:id', requireAuth, requireAdmin, validate(schemas.orderUpdateSchema), orders.adminUpdateOrder);

// Coupons
router.post('/coupons/validate', coupons.validateCouponPublic);
router.get('/coupons', requireAuth, requireAdmin, coupons.listCoupons);
router.post('/coupons', requireAuth, requireAdmin, validate(schemas.couponUpsertSchema), coupons.createCoupon);
router.put('/coupons/:id', requireAuth, requireAdmin, validate(schemas.couponUpsertSchema), coupons.updateCoupon);
router.delete('/coupons/:id', requireAuth, requireAdmin, coupons.deleteCoupon);

// Reviews
router.get('/reviews/product/:productId', reviews.getProductReviews);
router.post('/reviews', optionalAuth, validate(schemas.reviewCreateSchema), reviews.createReview);
router.get('/admin/reviews', requireAuth, requireAdmin, reviews.adminListReviews);
router.put('/admin/reviews/:id', requireAuth, requireAdmin, reviews.adminUpdateReview);
router.delete('/admin/reviews/:id', requireAuth, requireAdmin, reviews.adminDeleteReview);

// Banners
router.get('/banners', optionalAuth, banners.listBanners);
router.post('/banners', requireAuth, requireAdmin, validate(schemas.bannerUpsertSchema), banners.createBanner);
router.put('/banners/:id', requireAuth, requireAdmin, validate(schemas.bannerUpsertSchema), banners.updateBanner);
router.delete('/banners/:id', requireAuth, requireAdmin, banners.deleteBanner);

// Dynamic Page Sections & CMS Pages (Website Builder)
router.get('/sections', optionalAuth, cms.listSections);
router.post('/sections', requireAuth, requireAdmin, validate(schemas.sectionUpsertSchema), cms.createSection);
router.put('/sections/reorder', requireAuth, requireAdmin, cms.reorderSections);
router.put('/sections/:id', requireAuth, requireAdmin, validate(schemas.sectionUpsertSchema), cms.updateSection);
router.delete('/sections/:id', requireAuth, requireAdmin, cms.deleteSection);

router.get('/pages', optionalAuth, cms.listPages);
router.get('/pages/:slug', optionalAuth, cms.getPageBySlug);
router.post('/pages', requireAuth, requireAdmin, validate(schemas.cmsPageUpsertSchema), cms.createPage);
router.put('/pages/:id', requireAuth, requireAdmin, validate(schemas.cmsPageUpsertSchema), cms.updatePage);
router.delete('/pages/:id', requireAuth, requireAdmin, cms.deletePage);

// Newsletter & Contact
router.post('/newsletter/subscribe', validate(schemas.newsletterSchema), newsletter.subscribe);
router.get('/newsletter', requireAuth, requireAdmin, newsletter.listSubscribers);
router.get('/newsletter/export', requireAuth, requireAdmin, newsletter.exportSubscribersCsv);
router.put('/newsletter/:id', requireAuth, requireAdmin, newsletter.updateSubscriber);
router.delete('/newsletter/:id', requireAuth, requireAdmin, newsletter.deleteSubscriber);
router.post('/contact', validate(schemas.contactSchema), contact.submitContact);

// Admin Contact Inquiries Inbox
router.get('/admin/inquiries', requireAuth, requireAdmin, contact.listInquiries);
router.put('/admin/inquiries/:id', requireAuth, requireAdmin, contact.updateInquiryStatus);
router.post('/admin/inquiries/:id/reply', requireAuth, requireAdmin, contact.replyToInquiry);
router.delete('/admin/inquiries/:id', requireAuth, requireAdmin, contact.deleteInquiry);

// Public Settings + Admin Settings / Dashboard / Customers / Reports / Backups
router.get('/settings/public', admin.getPublicSettings);
router.get('/admin/dashboard', requireAuth, requireAdmin, admin.getDashboardStats);
router.get('/admin/reports', requireAuth, requireAdmin, admin.getDashboardStats);
router.get('/admin/customers', requireAuth, requireAdmin, admin.listCustomers);
router.get('/admin/customers/:id', requireAuth, requireAdmin, admin.getCustomerDetail);
router.put('/admin/customers/:id', requireAuth, requireAdmin, admin.updateCustomer);
router.delete('/admin/customers/:id', requireAuth, requireAdmin, admin.deleteCustomer);
router.get('/admin/settings', requireAuth, requireAdmin, admin.getPublicSettings);
router.put('/admin/settings', requireAuth, requireAdmin, admin.updateSettings);
router.get('/admin/activity-logs', requireAuth, requireAdmin, admin.getActivityLogs);
router.get('/admin/backups', requireAuth, requireAdmin, admin.getBackups);
router.post('/admin/backups', requireAuth, requireAdmin, admin.triggerBackup);

// Admin SMTP Configuration & Email Delivery Logs / Resend
router.get('/admin/smtp', requireAuth, requireAdmin, email.getSmtpConfig);
router.put('/admin/smtp', requireAuth, requireAdmin, email.updateSmtpConfig);
router.post('/admin/smtp/test', requireAuth, requireAdmin, email.testSmtp);
router.get('/admin/emails', requireAuth, requireAdmin, email.listEmailLogs);
router.post('/admin/emails/send', requireAuth, requireAdmin, email.sendCustomEmail);
router.post('/admin/emails/resend-failed', requireAuth, requireAdmin, email.resendFailedBulk);
router.post('/admin/emails/:id/resend', requireAuth, requireAdmin, email.resendEmail);
router.delete('/admin/emails/:id', requireAuth, requireAdmin, email.deleteEmailLog);

// Admin WhatsApp Business Configuration & Delivery Logs / Resend
router.get('/admin/whatsapp', requireAuth, requireAdmin, whatsapp.getWhatsAppConfig);
router.put('/admin/whatsapp', requireAuth, requireAdmin, whatsapp.updateWhatsAppConfig);
router.get('/admin/whatsapp/logs', requireAuth, requireAdmin, whatsapp.listWhatsAppLogs);
router.post('/admin/whatsapp/send', requireAuth, requireAdmin, whatsapp.sendCustomWhatsApp);
router.post('/admin/whatsapp/resend-failed', requireAuth, requireAdmin, whatsapp.resendFailedBulk);
router.post('/admin/whatsapp/logs/:id/resend', requireAuth, requireAdmin, whatsapp.resendWhatsApp);
router.delete('/admin/whatsapp/logs/:id', requireAuth, requireAdmin, whatsapp.deleteWhatsAppLog);

module.exports = router;
