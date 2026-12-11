import React, { Suspense, useEffect } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import Layout from '@/src/components/Layout';
import SeoManager from '@/src/components/SeoManager';
import HomePage from '@/src/pages/HomePage';

const ProductsPage = React.lazy(() => import('@/src/pages/ProductsPage'));
const ProductDetailPage = React.lazy(() => import('@/src/pages/ProductDetailPage'));
const CartPage = React.lazy(() => import('@/app/cart/page'));
const CheckoutPage = React.lazy(() => import('@/app/checkout/page'));
const OrderSuccessPage = React.lazy(() => import('@/src/pages/OrderSuccessPage'));
const WishlistPage = React.lazy(() => import('@/app/wishlist/WishlistClient'));
const ContactPage = React.lazy(() => import('@/app/contact/page'));
const AboutPage = React.lazy(() => import('@/src/pages/AboutPage'));
const BrandsPage = React.lazy(() => import('@/src/pages/BrandsPage'));
const AccountPage = React.lazy(() => import('@/app/account/AccountClient'));
const LoginPage = React.lazy(() => import('@/app/login/LoginClient'));
const TrackOrderPage = React.lazy(() => import('@/src/pages/TrackOrderPage'));
const AdminPage = React.lazy(() => import('@/src/pages/AdminPage'));
const PolicyPage = React.lazy(() => import('@/src/pages/PolicyPage'));
const NotFoundPage = React.lazy(() => import('@/src/pages/NotFoundPage'));

function RouteLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-[#FDFDFD]">
      <div className="w-8 h-8 rounded-full border-3 border-[#E2EBF2] border-t-[#0097F3] animate-spin" aria-label="Loading page" />
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <>
      <SeoManager />
      <ScrollToTop />
      <Suspense fallback={<RouteLoader />}>
        <Routes>
        <Route element={<Layout />}>
          {/* Main Pages */}
          <Route path="/" element={<HomePage />} />
          <Route path="/appliances" element={<ProductsPage defaultDepartment="appliances" />} />
          <Route path="/appliances/:sub" element={<ProductsPage defaultDepartment="appliances" />} />
          <Route path="/furniture" element={<ProductsPage defaultDepartment="furniture" />} />
          <Route path="/furniture/:sub" element={<ProductsPage defaultDepartment="furniture" />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/shop" element={<ProductsPage />} />
          <Route path="/product/:slug" element={<ProductDetailPage />} />

          {/* Commerce Flows */}
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/order-success" element={<OrderSuccessPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/compare" element={<Navigate to="/products" replace />} />

          {/* Informational Pages */}
          <Route path="/about" element={<AboutPage />} />
          <Route path="/brands" element={<BrandsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/track-order" element={<TrackOrderPage />} />

          {/* Account & Auth */}
          <Route path="/orders" element={<AccountPage />} />
          <Route path="/my-orders" element={<AccountPage />} />
          <Route path="/account/*" element={<AccountPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<LoginPage isRegisterMode />} />
          <Route path="/signup" element={<LoginPage isRegisterMode />} />

          {/* Customer Service & Policies */}
          <Route path="/shipping-policy" element={<PolicyPage type="shipping" />} />
          <Route path="/return-policy" element={<PolicyPage type="return" />} />
          <Route path="/privacy-policy" element={<PolicyPage type="privacy" />} />
          <Route path="/terms" element={<PolicyPage type="terms" />} />
          <Route path="/faq" element={<PolicyPage type="faq" />} />

          {/* Administration */}
          <Route path="/admin/*" element={<AdminPage />} />
          <Route path="/admin" element={<AdminPage />} />

          {/* 404 Catch-all */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      </Suspense>
    </>
  );
}
