import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';

import { ToastProvider } from './contexts/ToastContext';
import { AuthProvider } from './contexts/AuthContext';
import { StoreProvider } from './contexts/StoreContext';
import { CartProvider } from './contexts/CartContext';
import { WishlistProvider } from './contexts/WishlistContext';

import StorefrontLayout from './components/layout/StorefrontLayout';
import { CustomerRoute, AdminRoute } from './components/layout/ProtectedRoute';
import { PageLoader } from './components/common/LoadingSkeleton';
import ScrollToTop from './components/common/ScrollToTop';

// Storefront pages
import HomePage from './pages/public/HomePage';
import CatalogPage from './pages/public/CatalogPage';
import BrandsPage from './pages/public/BrandsPage';
import BrandDetailPage from './pages/public/BrandDetailPage';
import ProductDetailPage from './pages/public/ProductDetailPage';
import CartPage from './pages/public/CartPage';
import CheckoutPage from './pages/public/CheckoutPage';
import WishlistPage from './pages/public/WishlistPage';
import TrackOrderPage from './pages/public/TrackOrderPage';
import AboutPage from './pages/public/AboutPage';
import ContactPage from './pages/public/ContactPage';
import CustomCmsPage from './pages/public/CustomCmsPage';
import {
  FaqsPage,
  ShippingPage,
  ReturnsPage,
  PrivacyPolicyPage,
  TermsPage,
  NotFoundPage,
} from './pages/public/InfoPages';

// Auth & Account pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import { ForgotPasswordPage, ResetPasswordPage } from './pages/auth/ForgotPasswordPage';
import AccountLayout from './pages/account/AccountLayout';
import AccountOverviewPage from './pages/account/AccountOverviewPage';
import AccountOrdersPage from './pages/account/AccountOrdersPage';
import OrderDetailPage from './pages/account/OrderDetailPage';

// Code-split Admin Dashboard
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));
const AdminLayout = lazy(() => import('./components/dashboard/AdminLayout'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminSectionsPage = lazy(() => import('./pages/admin/AdminSectionsPage'));
const AdminPagesPage = lazy(() => import('./pages/admin/AdminPagesPage'));
const AdminProductsPage = lazy(() => import('./pages/admin/AdminProductsPage'));
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminCategoriesPage'));
const AdminBrandsPage = lazy(() => import('./pages/admin/AdminBrandsPage'));
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage'));
const AdminCustomersPage = lazy(() => import('./pages/admin/AdminCustomersPage'));
const AdminCouponsPage = lazy(() => import('./pages/admin/AdminCouponsPage'));
const AdminBannersPage = lazy(() => import('./pages/admin/AdminBannersPage'));
const AdminNewsletterPage = lazy(() => import('./pages/admin/AdminNewsletterPage'));
const AdminReviewsPage = lazy(() => import('./pages/admin/AdminReviewsPage'));
const AdminInquiriesPage = lazy(() => import('./pages/admin/AdminInquiriesPage'));
const AdminEmailsPage = lazy(() => import('./pages/admin/AdminEmailsPage'));
const AdminWhatsAppPage = lazy(() => import('./pages/admin/AdminWhatsAppPage'));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'));

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ScrollToTop />
        <ToastProvider>
          <AuthProvider>
            <StoreProvider>
              <CartProvider>
                <WishlistProvider>
                  <Suspense fallback={<PageLoader />}>
                    <Routes>
                      {/* Admin Auth & Protected Admin Panel */}
                      <Route path="/admin/login" element={<AdminLoginPage />} />
                      <Route
                        path="/admin"
                        element={
                          <AdminRoute>
                            <AdminLayout />
                          </AdminRoute>
                        }
                      >
                        <Route index element={<AdminDashboardPage />} />
                        <Route path="sections" element={<AdminSectionsPage />} />
                        <Route path="pages" element={<AdminPagesPage />} />
                        <Route path="products" element={<AdminProductsPage />} />
                        <Route path="categories" element={<AdminCategoriesPage />} />
                        <Route path="brands" element={<AdminBrandsPage />} />
                        <Route path="orders" element={<AdminOrdersPage />} />
                        <Route path="customers" element={<AdminCustomersPage />} />
                        <Route path="coupons" element={<AdminCouponsPage />} />
                        <Route path="banners" element={<AdminBannersPage />} />
                        <Route path="newsletter" element={<AdminNewsletterPage />} />
                        <Route path="reviews" element={<AdminReviewsPage />} />
                        <Route path="inquiries" element={<AdminInquiriesPage />} />
                        <Route path="emails" element={<AdminEmailsPage />} />
                        <Route path="whatsapp" element={<AdminWhatsAppPage />} />
                        <Route path="settings" element={<AdminSettingsPage />} />
                      </Route>

                      {/* Public & Customer Storefront Routes (All 32+ routes) */}
                      <Route element={<StorefrontLayout />}>
                        <Route path="/" element={<HomePage />} />

                        <Route
                          path="/new-in"
                          element={
                            <CatalogPage
                              title="New Arrivals"
                              subtitle="Freshly dropped designer pret, festive chiffon, embroidered lawn, and tailored menswear."
                              presetFilters={{ newArrival: 'true' }}
                              breadcrumbs={[{ label: 'New In' }]}
                            />
                          }
                        />
                        <Route
                          path="/ladies"
                          element={
                            <CatalogPage
                              title="Ladies Collection"
                              subtitle="Discover luxury Pakistani pret, festive formals, and unstitched summer lawn."
                              presetFilters={{ category: 'ladies' }}
                              breadcrumbs={[{ label: 'Ladies' }]}
                            />
                          }
                        />
                        <Route
                          path="/ladies/pret"
                          element={
                            <CatalogPage
                              title="Ladies Pret"
                              subtitle="Ready-to-wear embroidered kurtas, raw silk formals, and seasonal eastern silhouettes."
                              presetFilters={{ category: 'ladies', subcategory: 'ladies-pret' }}
                              breadcrumbs={[{ label: 'Ladies', to: '/ladies' }, { label: 'Ladies Pret' }]}
                              hideCategory
                            />
                          }
                        />
                        <Route
                          path="/ladies/unstitched"
                          element={
                            <CatalogPage
                              title="Ladies Unstitched"
                              subtitle="Three-piece unstitched schiffli chikankari, Swiss lawn, and festive fabrics tailored your way."
                              presetFilters={{ category: 'ladies', subcategory: 'ladies-unstitched' }}
                              breadcrumbs={[{ label: 'Ladies', to: '/ladies' }, { label: 'Ladies Unstitched' }]}
                              hideCategory
                            />
                          }
                        />
                        <Route
                          path="/gents"
                          element={
                            <CatalogPage
                              title="Gents Collection"
                              subtitle="Refined menswear spanning Egyptian cotton kurtas, jamawar waistcoats, and tropical wool suiting."
                              presetFilters={{ category: 'gents' }}
                              breadcrumbs={[{ label: 'Gents' }]}
                            />
                          }
                        />
                        <Route
                          path="/gents/suits"
                          element={
                            <CatalogPage
                              title="Gents Suits & Waistcoats"
                              subtitle="Tailored two-piece suiting and ceremonial waistcoats designed for modern elegance."
                              presetFilters={{ category: 'gents', subcategory: 'gents-suits' }}
                              breadcrumbs={[{ label: 'Gents', to: '/gents' }, { label: 'Gents Suits' }]}
                              hideCategory
                            />
                          }
                        />
                        <Route
                          path="/gents/kurtas"
                          element={
                            <CatalogPage
                              title="Gents Kurtas"
                              subtitle="Mercerized cotton, embroidered festive kurtas, and everyday shalwar kameez sets."
                              presetFilters={{ category: 'gents', subcategory: 'gents-kurtas' }}
                              breadcrumbs={[{ label: 'Gents', to: '/gents' }, { label: 'Gents Kurtas' }]}
                              hideCategory
                            />
                          }
                        />
                        <Route
                          path="/western"
                          element={
                            <CatalogPage
                              title="Western Collection"
                              subtitle="Effortless modern layering, botanical co-ords, structured overshirts, and smart-casual blazers."
                              presetFilters={{ category: 'western' }}
                              breadcrumbs={[{ label: 'Western' }]}
                              hideCategory
                            />
                          }
                        />
                        <Route
                          path="/sale"
                          element={
                            <CatalogPage
                              title="The All-Brands Sale — Up to 70% Off"
                              subtitle="Limited-time savings across designer ladies wear, gents suiting, kurtas, and western styles."
                              presetFilters={{ onSale: 'true' }}
                              breadcrumbs={[{ label: 'Sale' }]}
                            />
                          }
                        />
                        <Route
                          path="/shop"
                          element={
                            <CatalogPage
                              title="Shop All Collection"
                              subtitle="Browse every available piece across Ladies, Gents, and Western collections."
                              breadcrumbs={[{ label: 'Shop All' }]}
                            />
                          }
                        />
                        <Route
                          path="/search"
                          element={
                            <CatalogPage
                              title="Search Results"
                              subtitle="Find garments by fabric, style, brand, or SKU."
                              breadcrumbs={[{ label: 'Search' }]}
                              isSearchPage
                            />
                          }
                        />

                        <Route path="/brands" element={<BrandsPage />} />
                        <Route path="/brands/:slug" element={<BrandDetailPage />} />
                        <Route path="/product/:slug" element={<ProductDetailPage />} />
                        <Route path="/cart" element={<CartPage />} />
                        <Route path="/checkout" element={<CheckoutPage />} />
                        <Route path="/wishlist" element={<WishlistPage />} />
                        <Route path="/track-order" element={<TrackOrderPage />} />

                        {/* Auth */}
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/register" element={<RegisterPage />} />
                        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                        <Route path="/reset-password" element={<ResetPasswordPage />} />

                        {/* Protected Customer Account */}
                        <Route
                          path="/account"
                          element={
                            <CustomerRoute>
                              <AccountLayout />
                            </CustomerRoute>
                          }
                        >
                          <Route index element={<AccountOverviewPage />} />
                          <Route path="orders" element={<AccountOrdersPage />} />
                          <Route path="orders/:id" element={<OrderDetailPage />} />
                        </Route>

                        {/* Information & Policy Pages */}
                        <Route path="/about" element={<AboutPage />} />
                        <Route path="/contact" element={<ContactPage />} />
                        <Route path="/faqs" element={<FaqsPage />} />
                        <Route path="/shipping" element={<ShippingPage />} />
                        <Route path="/returns" element={<ReturnsPage />} />
                        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                        <Route path="/terms" element={<TermsPage />} />
                        <Route path="/page/:slug" element={<CustomCmsPage />} />

                        {/* 404 */}
                        <Route path="*" element={<NotFoundPage />} />
                      </Route>
                    </Routes>
                  </Suspense>
                </WishlistProvider>
              </CartProvider>
            </StoreProvider>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
