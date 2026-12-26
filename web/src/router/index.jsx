import { createBrowserRouter, Navigate } from "react-router-dom";
import ShopLayout from "@/layouts/ShopLayout.jsx";
import RequireAuth from "@/components/RequireAuth.jsx";

import HomePage from "@/pages/shop/HomePage.jsx";
import ProductsPage from "@/pages/shop/ProductsPage.jsx";
import ProductDetailPage from "@/pages/shop/ProductDetailPage.jsx";
import CategoriesPage from "@/pages/shop/CategoriesPage.jsx";
import BrandsPage from "@/pages/shop/BrandsPage.jsx";
import CartPage from "@/pages/shop/CartPage.jsx";
import CheckoutPage from "@/pages/shop/CheckoutPage.jsx";
import OrderConfirmPage from "@/pages/shop/OrderConfirmPage.jsx";
import PhotoSearchPage from "@/pages/shop/PhotoSearchPage.jsx";
import PrivacyPolicyPage from "@/pages/shop/PrivacyPolicyPage.jsx";
import LoginPage from "@/pages/auth/LoginPage.jsx";
import RegisterPage from "@/pages/auth/RegisterPage.jsx";
import ForgotPasswordPage from "@/pages/auth/ForgotPasswordPage.jsx";
import ResetPasswordPage from "@/pages/auth/ResetPasswordPage.jsx";
import OrdersPage from "@/pages/account/OrdersPage.jsx";
import OrderDetailPage from "@/pages/account/OrderDetailPage.jsx";
import ProfilePage from "@/pages/account/ProfilePage.jsx";
import WishlistPage from "@/pages/account/WishlistPage.jsx";

const router = createBrowserRouter([
  {
    path: "/",
    element: <ShopLayout />,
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
      { path: "privacy-policy", element: <PrivacyPolicyPage /> },
      {
        path: "account",
        children: [
          { index: true, element: <Navigate to="orders" replace /> },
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
    ],
  },
  {
    path: "/auth",
    children: [
      { path: "login", element: <LoginPage /> },
      { path: "register", element: <RegisterPage /> },
      { path: "forgot-password", element: <ForgotPasswordPage /> },
      { path: "reset-password", element: <ResetPasswordPage /> },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);

export default router;
