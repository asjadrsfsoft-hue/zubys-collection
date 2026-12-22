# Zuby's Collection — REST API Reference

Base URL (Local): `http://localhost:4000/api`

Authentication uses `HTTP-only` cookies (`zubys_token`) or `Authorization: Bearer <token>`.

## Public & Storefront Endpoints

- `GET /api/health` — Service health status
- `GET /api/settings/public` — Editable store metadata, shipping thresholds, announcement bar, social links
- `GET /api/banners` — Active storefront hero & promotional banners
- `GET /api/categories` — Active category hierarchy
- `GET /api/brands` & `GET /api/brands/:slug` — Brands directory & individual brand metadata
- `GET /api/products` — Filtered, paginated, searchable product listing (`q`, `category`, `subcategory`, `brand`, `size`, `color`, `minPrice`, `maxPrice`, `onSale`, `bestseller`, `newArrival`, `inStock`, `sort`, `page`, `limit`)
- `GET /api/products/slug/:slug` — Product detail with images, variants, approved reviews, and related items
- `GET /api/cart`, `POST /api/cart/items`, `PUT /api/cart/items/:itemId`, `DELETE /api/cart/items/:itemId`, `DELETE /api/cart`, `POST /api/cart/coupon`, `DELETE /api/cart/coupon`
- `POST /api/coupons/validate` — Public coupon preview
- `POST /api/orders` — Transaction-safe order creation with server-side price/coupon/stock verification
- `GET /api/orders/track?orderNumber=...&email=...` — Public order tracking timeline
- `POST /api/reviews` & `GET /api/reviews/product/:productId`
- `POST /api/newsletter/subscribe`
- `POST /api/contact`
- `GET /sitemap.xml` & `GET /robots.txt`

## Authentication & Customer Account

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `PUT /api/auth/profile`, `PUT /api/auth/password`
- `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`
- `GET /api/users/addresses`, `POST /api/users/addresses`, `PUT /api/users/addresses/:id`, `DELETE /api/users/addresses/:id`
- `GET /api/wishlist`, `POST /api/wishlist/toggle`, `DELETE /api/wishlist/:productId`
- `GET /api/orders/my`, `GET /api/orders/my/:id`

## Admin Endpoints (Requires `ADMIN` / `SUPER_ADMIN` / `STAFF`)

- `GET /api/auth/admin/setup-status`, `POST /api/auth/admin/setup`, `POST /api/auth/admin/login`
- `GET /api/admin/dashboard` & `GET /api/admin/reports` (supports `period=all|daily|weekly|monthly|yearly`, `from`, `to`)
- `POST|PUT|DELETE /api/products`, `POST /api/products/bulk`, `POST /api/uploads/images`
- `POST|PUT|DELETE /api/categories`
- `POST|PUT|DELETE /api/brands`
- `GET /api/admin/orders`, `GET /api/admin/orders/:id`, `PUT /api/admin/orders/:id`, `GET /api/admin/orders/export`
- `GET /api/admin/customers`, `GET /api/admin/customers/:id`, `PUT /api/admin/customers/:id`, `DELETE /api/admin/customers/:id`
- `GET|POST|PUT|DELETE /api/coupons`
- `POST|PUT|DELETE /api/banners`
- `GET /api/newsletter`, `PUT|DELETE /api/newsletter/:id`, `GET /api/newsletter/export`
- `GET /api/admin/reviews`, `PUT|DELETE /api/admin/reviews/:id`
- `GET|PUT /api/admin/settings`
- `GET /api/admin/activity-logs`
- `GET|POST /api/admin/backups`
