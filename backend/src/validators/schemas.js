const { z } = require('zod');

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  phone: z.string().trim().min(7, 'Valid phone number is required').max(30).optional().or(z.literal('')),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional().nullable(),
  whatsapp: z.string().trim().max(30).optional().nullable(),
});

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
});

const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Invalid reset token'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

const addressSchema = z.object({
  label: z.string().trim().min(1).max(50).default('Home'),
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(30),
  whatsapp: z.string().trim().max(30).optional().nullable(),
  addressLine1: z.string().trim().min(5, 'Complete street address is required').max(250),
  addressLine2: z.string().trim().max(250).optional().nullable(),
  city: z.string().trim().min(2).max(80),
  province: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().max(20).optional().nullable(),
  isDefault: z.boolean().optional().default(false),
});

const cartAddSchema = z.object({
  productId: z.coerce.number().int().positive(),
  variantId: z.coerce.number().int().positive().optional().nullable(),
  quantity: z.coerce.number().int().min(1).max(50).default(1),
});

const cartUpdateSchema = z.object({
  quantity: z.coerce.number().int().min(0).max(50),
});

const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, 'Full name is required').max(120),
  customerEmail: z.string().trim().email('Valid email is required').toLowerCase(),
  customerPhone: z.string().trim().min(7, 'Phone number is required').max(30),
  whatsapp: z.string().trim().max(30).optional().nullable(),
  shippingAddress: z.string().trim().min(5, 'Delivery address is required').max(300),
  city: z.string().trim().min(2, 'City is required').max(80),
  province: z.string().trim().min(2, 'Province is required').max(80),
  postalCode: z.string().trim().max(20).optional().nullable(),
  paymentMethod: z.enum(['COD', 'BANK_TRANSFER']),
  couponCode: z.string().trim().max(40).optional().nullable(),
  customerNotes: z.string().trim().max(500).optional().nullable(),
});

const reviewCreateSchema = z.object({
  productId: z.coerce.number().int().positive(),
  reviewerName: z.string().trim().min(2).max(80),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().nullable(),
  comment: z.string().trim().min(5, 'Review comment must be at least 5 characters').max(1500),
});

const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
});

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().max(30).optional().nullable(),
  subject: z.string().trim().min(2).max(160),
  message: z.string().trim().min(10).max(2000),
});

const productUpsertSchema = z.object({
  name: z.string().trim().min(2).max(180),
  slug: z.string().trim().max(200).optional(),
  sku: z.string().trim().min(2).max(80),
  brandId: z.coerce.number().int().positive(),
  categoryId: z.coerce.number().int().positive(),
  subcategoryId: z.coerce.number().int().positive().optional().nullable(),
  shortDescription: z.string().trim().max(400).optional().nullable(),
  description: z.string().trim().min(10),
  specifications: z.union([z.string(), z.record(z.any())]).optional().nullable(),
  price: z.coerce.number().positive(),
  salePrice: z.coerce.number().nonnegative().optional().nullable(),
  stockQuantity: z.coerce.number().int().nonnegative().default(0),
  lowStockThreshold: z.coerce.number().int().nonnegative().default(5),
  isBestseller: z.boolean().optional().default(false),
  isFeatured: z.boolean().optional().default(false),
  isNewArrival: z.boolean().optional().default(false),
  isPublished: z.boolean().optional().default(true),
  seoTitle: z.string().trim().max(160).optional().nullable(),
  seoDescription: z.string().trim().max(320).optional().nullable(),
  images: z.array(z.object({
    url: z.string().min(1),
    altText: z.string().optional().nullable(),
    isFeatured: z.boolean().optional().default(false),
    displayOrder: z.coerce.number().int().optional().default(0),
  })).optional(),
  variants: z.array(z.object({
    id: z.coerce.number().int().positive().optional(),
    size: z.string().trim().min(1).max(30),
    color: z.string().trim().min(1).max(50),
    colorHex: z.string().trim().max(20).optional().nullable(),
    sku: z.string().trim().min(2).max(90),
    stockQuantity: z.coerce.number().int().nonnegative().default(0),
    priceModifier: z.coerce.number().default(0),
    isActive: z.boolean().optional().default(true),
  })).optional(),
});

const categoryUpsertSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(140).optional(),
  description: z.string().trim().max(1000).optional().nullable(),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  parentId: z.coerce.number().int().positive().optional().nullable(),
  displayOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().optional().default(true),
});

const brandUpsertSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().max(140).optional(),
  logoUrl: z.string().trim().max(500).optional().nullable(),
  bannerUrl: z.string().trim().max(500).optional().nullable(),
  description: z.string().trim().max(1500).optional().nullable(),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  isHouseBrand: z.boolean().optional().default(false),
  displayOrder: z.coerce.number().int().default(0),
});

const couponUpsertSchema = z.object({
  code: z.string().trim().min(2).max(40).transform((v) => v.toUpperCase()),
  description: z.string().trim().max(300).optional().nullable(),
  discountType: z.enum(['PERCENTAGE', 'FIXED']),
  discountValue: z.coerce.number().positive(),
  minOrderAmount: z.coerce.number().nonnegative().default(0),
  maxDiscount: z.coerce.number().positive().optional().nullable(),
  usageLimit: z.coerce.number().int().positive().optional().nullable(),
  startsAt: z.string().optional().nullable(),
  expiresAt: z.string().optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

const bannerUpsertSchema = z.object({
  title: z.string().trim().min(2).max(160),
  subtitle: z.string().trim().max(160).optional().nullable(),
  description: z.string().trim().max(400).optional().nullable(),
  ctaText: z.string().trim().max(60).optional().nullable(),
  ctaUrl: z.string().trim().max(300).optional().nullable(),
  desktopImage: z.string().trim().min(1).max(500),
  mobileImage: z.string().trim().max(500).optional().nullable(),
  position: z.enum(['HERO', 'PROMO_LEFT', 'PROMO_RIGHT', 'CATEGORY_STRIP', 'SECONDARY']),
  displayOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().optional().default(true),
});

const orderUpdateSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED']).optional(),
  paymentStatus: z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED']).optional(),
  trackingNumber: z.string().trim().max(100).optional().nullable(),
  courierName: z.string().trim().max(100).optional().nullable(),
  internalNotes: z.string().trim().max(1000).optional().nullable(),
  statusNote: z.string().trim().max(500).optional().nullable(),
});

const sectionUpsertSchema = z.object({
  pageSlug: z.string().trim().min(1).max(100).default('home'),
  sectionType: z.enum([
    'HERO',
    'CATEGORY_GRID',
    'FEATURED_PRODUCTS',
    'PROMO_SPLIT',
    'BRANDS_STRIP',
    'EDITORIAL_STORY',
    'PROMO_BANNER_FULL',
    'FEATURES_BAR',
    'TESTIMONIALS',
    'CUSTOM_CONTENT',
  ]),
  title: z.string().trim().min(1, 'Section title is required').max(200),
  subtitle: z.string().trim().max(300).optional().nullable(),
  content: z.union([z.string(), z.record(z.any())]).optional().default({}),
  displayOrder: z.coerce.number().int().optional(),
  isActive: z.boolean().optional().default(true),
});

const cmsPageUpsertSchema = z.object({
  title: z.string().trim().min(2, 'Page title is required').max(180),
  slug: z.string().trim().max(140).optional(),
  subtitle: z.string().trim().max(400).optional().nullable(),
  heroImage: z.string().trim().max(500).optional().nullable(),
  body: z.string().optional().default(''),
  seoTitle: z.string().trim().max(180).optional().nullable(),
  seoDescription: z.string().trim().max(320).optional().nullable(),
  isPublished: z.boolean().optional().default(true),
  showInHeader: z.boolean().optional().default(false),
  showInFooter: z.boolean().optional().default(false),
});

module.exports = {
  registerSchema,
  loginSchema,
  profileUpdateSchema,
  passwordChangeSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  addressSchema,
  cartAddSchema,
  cartUpdateSchema,
  checkoutSchema,
  reviewCreateSchema,
  newsletterSchema,
  contactSchema,
  productUpsertSchema,
  categoryUpsertSchema,
  brandUpsertSchema,
  couponUpsertSchema,
  bannerUpsertSchema,
  orderUpdateSchema,
  sectionUpsertSchema,
  cmsPageUpsertSchema,
};
