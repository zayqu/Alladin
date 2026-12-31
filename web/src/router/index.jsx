import React from "react";
import { createBrowserRouter } from "react-router-dom";
import ShopLayout from "@/layouts/ShopLayout.jsx";
import RequireAuth from "@/components/RequireAuth.jsx";

import HomePage from "@/pages/shop/HomePage.jsx";
import ProductsPage from "@/pages/shop/ProductsPage.jsx";
import ProductDetailPage from "@/pages/shop/ProductDetailPage.jsx";
import CategoriesPage from "@/pages/shop/CategoriesPage.jsx";
import BrandsPage from "@/pages/shop/BrandsPage.jsx";
import CartPage from "@/pages/shop/CartPage.jsx";
import NotFoundPage from "@/pages/shop/NotFoundPage.jsx";
import PageProblem from "@/pages/PageProblem.jsx";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import { RETURNS, TERMS } from "@shared/help.js";

/** Loaded when it is opened, so the shop itself starts faster. */
function later(load) {
  const Page = React.lazy(load);
  return function LaterPage(props) {
    return <React.Suspense fallback={<PageSpinner />}><Page {...props} /></React.Suspense>;
  };
}
const CheckoutPage = later(() => import("@/pages/shop/CheckoutPage.jsx"));
const OrderConfirmPage = later(() => import("@/pages/shop/OrderConfirmPage.jsx"));
const PhotoSearchPage = later(() => import("@/pages/shop/PhotoSearchPage.jsx"));
const ShippingAgentsPage = later(() => import("@/pages/shop/ShippingAgentsPage.jsx"));
const OwnerTextPage = later(() => import("@/pages/shop/OwnerTextPage.jsx"));
const HelpPage = later(() => import("@/pages/shop/HelpPage.jsx"));
const MessagesPage = later(() => import("@/pages/account/MessagesPage.jsx"));
const RequestsPage = later(() => import("@/pages/account/RequestsPage.jsx"));
const NewRequestPage = later(() => import("@/pages/account/NewRequestPage.jsx"));
const RequestPage = later(() => import("@/pages/account/RequestPage.jsx"));
const QuotePage = later(() => import("@/pages/account/QuotePage.jsx"));
const NotificationsPage = later(() => import("@/pages/account/NotificationsPage.jsx"));
const NoticeSettingsPage = later(() => import("@/pages/account/NoticeSettingsPage.jsx"));
const AccountPage = later(() => import("@/pages/account/AccountPage.jsx"));
const PrivacyPolicyPage = later(() => import("@/pages/shop/PrivacyPolicyPage.jsx"));
const LoginPage = later(() => import("@/pages/auth/LoginPage.jsx"));
const RegisterPage = later(() => import("@/pages/auth/RegisterPage.jsx"));
const ForgotPasswordPage = later(() => import("@/pages/auth/ForgotPasswordPage.jsx"));
const ResetPasswordPage = later(() => import("@/pages/auth/ResetPasswordPage.jsx"));
const OrdersPage = later(() => import("@/pages/account/OrdersPage.jsx"));
const OrderDetailPage = later(() => import("@/pages/account/OrderDetailPage.jsx"));
const ProfilePage = later(() => import("@/pages/account/ProfilePage.jsx"));
const WishlistPage = later(() => import("@/pages/account/WishlistPage.jsx"));

const router = createBrowserRouter([
  {
    path: "/",
    element: <ShopLayout />,
    errorElement: <PageProblem />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "products", element: <ProductsPage /> },
      { path: "products/:idOrSlug", element: <ProductDetailPage /> },
      { path: "categories", element: <CategoriesPage /> },
      { path: "categories/:idOrSlug", element: <ProductsPage /> },
      { path: "brands", element: <BrandsPage /> },
      { path: "brands/:idOrSlug", element: <ProductsPage /> },
      { path: "cart", element: <CartPage /> },
      {
        path: "checkout",
        element: (
          <RequireAuth>
            <CheckoutPage />
          </RequireAuth>
        ),
      },
      { path: "order-confirm/:orderId", element: <OrderConfirmPage /> },
      { path: "photo-search", element: <PhotoSearchPage /> },
      { path: "returns", element: <OwnerTextPage key="returns" url="/api/v1/getReturnsPolicyPublic" words={RETURNS} /> },
      { path: "shipping-agents", element: <ShippingAgentsPage /> },
      { path: "terms", element: <OwnerTextPage key="terms" url="/api/v1/getTermsPublic" words={TERMS} /> },
      { path: "help", element: <HelpPage /> },
      { path: "privacy-policy", element: <PrivacyPolicyPage /> },
      {
        path: "account",
        children: [
          { index: true, element: <AccountPage /> },
          {
            path: "orders",
            element: (
              <RequireAuth>
                <OrdersPage />
              </RequireAuth>
            ),
          },
          {
            path: "orders/:id",
            element: (
              <RequireAuth>
                <OrderDetailPage />
              </RequireAuth>
            ),
          },
          {
            path: "requests",
            element: (
              <RequireAuth>
                <RequestsPage />
              </RequireAuth>
            ),
          },
          {
            path: "requests/new",
            element: (
              <RequireAuth>
                <NewRequestPage />
              </RequireAuth>
            ),
          },
          {
            path: "requests/:id",
            element: (
              <RequireAuth>
                <RequestPage />
              </RequireAuth>
            ),
          },
          {
            path: "requests/:id/prices/:quoteId",
            element: (
              <RequireAuth>
                <QuotePage />
              </RequireAuth>
            ),
          },
          {
            path: "notifications",
            element: (
              <RequireAuth>
                <NotificationsPage />
              </RequireAuth>
            ),
          },
          {
            path: "notifications/settings",
            element: (
              <RequireAuth>
                <NoticeSettingsPage />
              </RequireAuth>
            ),
          },
          {
            path: "messages/:topic?",
            element: (
              <RequireAuth>
                <MessagesPage />
              </RequireAuth>
            ),
          },
          {
            path: "profile",
            element: (
              <RequireAuth>
                <ProfilePage />
              </RequireAuth>
            ),
          },
          {
            path: "wishlist",
            element: (
              <RequireAuth>
                <WishlistPage />
              </RequireAuth>
            ),
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
  {
    path: "/auth",
    errorElement: <PageProblem />,
    children: [
      { path: "login", element: <LoginPage /> },
      { path: "register", element: <RegisterPage /> },
      { path: "forgot-password", element: <ForgotPasswordPage /> },
      { path: "reset-password", element: <ResetPasswordPage /> },
    ],
  },
]);

export default router;
