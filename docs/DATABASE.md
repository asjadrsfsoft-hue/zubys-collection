# Zuby's Collection — SQLite Database Architecture

Database File: `database/zubys.db`  
ORM & Migrations: Prisma (`backend/prisma/schema.prisma`, `backend/prisma/migrations/`)  
SQLite Mode: `WAL` (Write-Ahead Logging) with `PRAGMA foreign_keys = ON`.

## Normalized Tables (23 Total)

1. `roles` — Role-based access control (`CUSTOMER`, `STAFF`, `ADMIN`, `SUPER_ADMIN`)
2. `users` — Customers and administrators (salted bcrypt password hashes)
3. `categories` — Hierarchical self-referencing categories (`parent_id`)
4. `brands` — Pakistani designer directory & Zuby's signature house lines
5. `products` — Core catalog items with unique SKUs, slugs, pricing, SEO fields, and merchandising flags
6. `product_images` — Multiple gallery images per product with featured indicator & sort order
7. `product_variants` — Size, color, hex swatch, variant SKU, and independent stock counts
8. `addresses` — Customer saved shipping addresses
9. `carts` — User-linked and guest-session-linked shopping bags
10. `cart_items` — Line items referencing products and optional variants
11. `wishlists` — Per-customer wishlists
12. `wishlist_items` — Saved product references
13. `coupons` — Percentage and fixed discount rules with minimums, caps, usage limits, and expiry
14. `coupon_usage` — Audit log of coupon redemptions per order
15. `orders` — Confirmed orders with server-calculated totals, payment method/status, tracking info
16. `order_items` — Point-in-time snapshot of purchased items, SKUs, sizes, colors, and unit prices
17. `order_status_history` — Full chronological log of status changes with notes and admin actor
18. `reviews` — Moderated product reviews (`PENDING`, `APPROVED`, `REJECTED`)
19. `banners` — Admin-managed desktop/mobile hero and promotional banners
20. `newsletter_subscribers` — Validated unique email subscribers
21. `settings` — Key-value store configuration (store details, announcement bar, shipping, SEO)
22. `admin_activity_logs` — Audit trail for administrative mutations and contact inquiries
23. `password_reset_tokens` — SHA-256 hashed single-use expiring password recovery tokens

## Backups

Run `npm run db:backup` or click **Create Backup Now** in **Admin > Settings**. Backups use Node's native SQLite online backup API (`node:sqlite`) and are written to `database/backups/`.
