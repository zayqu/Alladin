import React from "react";
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
  useLocation,
} from "react-router-dom";
import AuthLayout from "@/layouts/AuthLayout.jsx";
import MainLayout from "@/layouts/MainLayout.jsx";
import DashboardPage from "@/pages/DashboardPage.jsx";
import LoginPage from "@/pages/LoginPage.jsx";
import ProductsPage from "@/pages/catalogue/ProductsPage.jsx";
import AddProductPage from "@/pages/catalogue/AddProductPage.jsx";
import EditProductPage from "@/pages/catalogue/EditProductPage.jsx";
import CategoriesPage from "@/pages/catalogue/CategoriesPage.jsx";
import AddCategoryPage from "@/pages/catalogue/AddCategoryPage.jsx";
import EditCategoryPage from "@/pages/catalogue/EditCategoryPage.jsx";
import BrandsPage from "@/pages/catalogue/BrandsPage.jsx";
import AddBrandPage from "@/pages/catalogue/AddBrandPage.jsx";
import EditBrandPage from "@/pages/catalogue/EditBrandPage.jsx";
import StockPage from "@/pages/inventory/StockPage.jsx";
import AddStockPage from "@/pages/inventory/AddStockPage.jsx";
import EditStockPage from "@/pages/inventory/EditStockPage.jsx";
import WarehousesPage from "@/pages/inventory/WarehousesPage.jsx";
import AddWarehousePage from "@/pages/inventory/AddWarehousePage.jsx";
import EditWarehousePage from "@/pages/inventory/EditWarehousePage.jsx";
import SuppliersPage from "@/pages/inventory/SuppliersPage.jsx";
import AddSupplierPage from "@/pages/inventory/AddSupplierPage.jsx";
import EditSupplierPage from "@/pages/inventory/EditSupplierPage.jsx";
import PurchaseOrdersPage from "@/pages/inventory/PurchaseOrdersPage.jsx";
import AddPurchaseOrderPage from "@/pages/inventory/AddPurchaseOrderPage.jsx";
import EditPurchaseOrderPage from "@/pages/inventory/EditPurchaseOrderPage.jsx";
import AllOrdersPage from "@/pages/orders/AllOrdersPage.jsx";
import OrderDetailPage from "@/pages/orders/OrderDetailPage.jsx";
import PendingOrdersPage from "@/pages/orders/PendingOrdersPage.jsx";
import ShippingPage from "@/pages/orders/ShippingPage.jsx";
import ShippingAgentsPage from "@/pages/orders/ShippingAgentsPage.jsx";
import AgentLayout from "@/layouts/AgentLayout.jsx";
import AgentJobsPage from "@/pages/agent/AgentJobsPage.jsx";
import AgentJobPage from "@/pages/agent/AgentJobPage.jsx";
import ReturnsPage from "@/pages/orders/ReturnsPage.jsx";
import AddReturnPage from "@/pages/orders/AddReturnPage.jsx";
import EditReturnPage from "@/pages/orders/EditReturnPage.jsx";
import RefundsPage from "@/pages/orders/RefundsPage.jsx";
import AddRefundPage from "@/pages/orders/AddRefundPage.jsx";
import EditRefundPage from "@/pages/orders/EditRefundPage.jsx";
import AllCustomersPage from "@/pages/customers/AllCustomersPage.jsx";
import AddCustomerPage from "@/pages/customers/AddCustomerPage.jsx";
import EditCustomerPage from "@/pages/customers/EditCustomerPage.jsx";
import GroupsPage from "@/pages/customers/GroupsPage.jsx";
import AddGroupPage from "@/pages/customers/AddGroupPage.jsx";
import EditGroupPage from "@/pages/customers/EditGroupPage.jsx";
import MessagesPage from "@/pages/customers/MessagesPage.jsx";
import ReviewsPage from "@/pages/customers/ReviewsPage.jsx";
import EditReviewPage from "@/pages/customers/EditReviewPage.jsx";
import CouponsPage from "@/pages/marketing/CouponsPage.jsx";
import AddCouponPage from "@/pages/marketing/AddCouponPage.jsx";
import EditCouponPage from "@/pages/marketing/EditCouponPage.jsx";
import DiscountsPage from "@/pages/marketing/DiscountsPage.jsx";
import AddDiscountPage from "@/pages/marketing/AddDiscountPage.jsx";
import EditDiscountPage from "@/pages/marketing/EditDiscountPage.jsx";
import BannersPage from "@/pages/marketing/BannersPage.jsx";
import AddBannerPage from "@/pages/marketing/AddBannerPage.jsx";
import EditBannerPage from "@/pages/marketing/EditBannerPage.jsx";
import CampaignsPage from "@/pages/marketing/CampaignsPage.jsx";
import AddCampaignPage from "@/pages/marketing/AddCampaignPage.jsx";
import EditCampaignPage from "@/pages/marketing/EditCampaignPage.jsx";
import SalesReportPage from "@/pages/reports/SalesReportPage.jsx";
import ProductsReportPage from "@/pages/reports/ProductsReportPage.jsx";
import CustomersReportPage from "@/pages/reports/CustomersReportPage.jsx";
import TrafficReportPage from "@/pages/reports/TrafficReportPage.jsx";
import TransactionsPage from "@/pages/payments/TransactionsPage.jsx";
import TransactionDetailPage from "@/pages/payments/TransactionDetailPage.jsx";
import GatewaysPage from "@/pages/payments/GatewaysPage.jsx";
import AddGatewayPage from "@/pages/payments/AddGatewayPage.jsx";
import EditGatewayPage from "@/pages/payments/EditGatewayPage.jsx";
import RequestsPage from "@/pages/sourcing/RequestsPage.jsx";
import RequestPage from "@/pages/sourcing/RequestPage.jsx";
import ProvidersPage from "@/pages/sourcing/ProvidersPage.jsx";
import AddProviderPage from "@/pages/sourcing/AddProviderPage.jsx";
import FindProductsPage from "@/pages/sourcing/FindProductsPage.jsx";
import FoundProductPage from "@/pages/sourcing/FoundProductPage.jsx";
import EditProviderPage from "@/pages/sourcing/EditProviderPage.jsx";
import PayoutsPage from "@/pages/payments/PayoutsPage.jsx";
import AddPayoutPage from "@/pages/payments/AddPayoutPage.jsx";
import EditPayoutPage from "@/pages/payments/EditPayoutPage.jsx";
import GeneralSettingsPage from "@/pages/settings/GeneralSettingsPage.jsx";
import ShippingSettingsPage from "@/pages/settings/ShippingSettingsPage.jsx";
import TaxSettingsPage from "@/pages/settings/TaxSettingsPage.jsx";
import UsersRolesPage from "@/pages/settings/UsersRolesPage.jsx";
import AddUserPage from "@/pages/settings/AddUserPage.jsx";
import EditUserPage from "@/pages/settings/EditUserPage.jsx";
import StoreSettingsPage from "@/pages/settings/StoreSettingsPage.jsx";
import AccessDeniedPage from "@/pages/AccessDeniedPage.jsx";
import ProfilePage from "@/pages/ProfilePage.jsx";
import { useUserStore } from "@/stores/userStore.js";
import {
  usePermissionStore,
  pathToSubmenuCode,
  pathRequiredAction,
  hasPermission,
  parentListPath,
} from "@/stores/permissionStore.js";

/** The pages of a shipping agent. After signing in, the agent comes back to the page from the email. */
const AgentRoute = () => {
  const isAuthenticated = useUserStore((state) => state.isAuthenticated);
  const isAgent = useUserStore((state) => state.user?.is_agent);
  const { pathname } = useLocation();
  if (!isAuthenticated()) {
    sessionStorage.setItem("alladin-admin-return-to", pathname);
    return <Navigate to="/" replace />;
  }
  return isAgent ? <AgentLayout /> : <Navigate to="/dashboard" replace />;
};

const ProtectedRoute = ({ children }) => {
  const isAuthenticated = useUserStore((state) => state.isAuthenticated);
  const isAgent = useUserStore((state) => state.user?.is_agent);
  const loaded = usePermissionStore((s) => s.loaded);
  const loadError = usePermissionStore((s) => s.loadError);
  const fetchPermissions = usePermissionStore((s) => s.fetchMyPermissions);
  const rights = usePermissionStore((s) => s.rights);
  const location = useLocation();

  if (!isAuthenticated()) {
    return <Navigate to="/" replace />;
  }
  if (isAgent) return <Navigate to="/agent" replace />;

  if (!loaded) {
    if (loadError) {
      return (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4" role="alert">
          <p>Couldn’t load your Admin permissions.</p>
          <button type="button" className="admin-btn-primary px-4 py-2" onClick={() => void fetchPermissions()}>
            Retry
          </button>
        </div>
      );
    }
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" />
      </div>
    );
  }

  const submenu = pathToSubmenuCode(location.pathname);
  const action = pathRequiredAction(location.pathname);

  if (submenu && !hasPermission(rights, submenu, action)) {
    if (action === "view") {
      return <AccessDeniedPage submenu={submenu} action={action} />;
    }
    return (
      <Navigate
        to={parentListPath(location.pathname)}
        replace
        state={{ accessDenied: action, submenu }}
      />
    );
  }

  return children;
};

const PublicRoute = ({ children }) => {
  const isAuthenticated = useUserStore((state) => state.isAuthenticated);
  return isAuthenticated() ? <Navigate to="/dashboard" replace /> : children;
};

const protectedElement = (element) => <ProtectedRoute>{element}</ProtectedRoute>;

const router = createBrowserRouter([
  {
    path: "/",
    element: <AuthLayout />,
    children: [
      {
        index: true,
        element: (
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        ),
      },
    ],
  },
  {
    path: "/agent",
    element: <AgentRoute />,
    children: [
      { index: true, element: <AgentJobsPage /> },
      { path: "jobs/:id", element: <AgentJobPage /> },
    ],
  },
  {
    path: "/",
    element: <MainLayout />,
    children: [
      { path: "dashboard", element: protectedElement(<DashboardPage />) },
      { path: "profile", element: protectedElement(<ProfilePage />) },
      { path: "catalogue/products", element: protectedElement(<ProductsPage />) },
      { path: "catalogue/products/add", element: protectedElement(<AddProductPage />) },
      { path: "catalogue/products/edit/:id", element: protectedElement(<EditProductPage />) },
      { path: "catalogue/categories", element: protectedElement(<CategoriesPage />) },
      { path: "catalogue/categories/add", element: protectedElement(<AddCategoryPage />) },
      { path: "catalogue/categories/edit/:id", element: protectedElement(<EditCategoryPage />) },
      { path: "catalogue/brands", element: protectedElement(<BrandsPage />) },
      { path: "catalogue/brands/add", element: protectedElement(<AddBrandPage />) },
      { path: "catalogue/brands/edit/:id", element: protectedElement(<EditBrandPage />) },
      { path: "inventory/stock", element: protectedElement(<StockPage />) },
      { path: "inventory/stock/add", element: protectedElement(<AddStockPage />) },
      { path: "inventory/stock/edit/:id", element: protectedElement(<EditStockPage />) },
      { path: "inventory/warehouses", element: protectedElement(<WarehousesPage />) },
      { path: "inventory/warehouses/add", element: protectedElement(<AddWarehousePage />) },
      { path: "inventory/warehouses/edit/:id", element: protectedElement(<EditWarehousePage />) },
      { path: "inventory/suppliers", element: protectedElement(<SuppliersPage />) },
      { path: "inventory/suppliers/add", element: protectedElement(<AddSupplierPage />) },
      { path: "inventory/suppliers/edit/:id", element: protectedElement(<EditSupplierPage />) },
      { path: "inventory/purchase-orders", element: protectedElement(<PurchaseOrdersPage />) },
      { path: "inventory/purchase-orders/add", element: protectedElement(<AddPurchaseOrderPage />) },
      { path: "inventory/purchase-orders/edit/:id", element: protectedElement(<EditPurchaseOrderPage />) },
      { path: "orders/all", element: protectedElement(<AllOrdersPage />) },
      { path: "orders/view/:id", element: protectedElement(<OrderDetailPage />) },
      { path: "orders/pending", element: protectedElement(<PendingOrdersPage />) },
      { path: "orders/shipping", element: protectedElement(<ShippingPage />) },
      { path: "orders/agents", element: protectedElement(<ShippingAgentsPage />) },
      { path: "orders/returns", element: protectedElement(<ReturnsPage />) },
      { path: "orders/returns/add", element: protectedElement(<AddReturnPage />) },
      { path: "orders/returns/edit/:id", element: protectedElement(<EditReturnPage />) },
      { path: "orders/refunds", element: protectedElement(<RefundsPage />) },
      { path: "orders/refunds/add", element: protectedElement(<AddRefundPage />) },
      { path: "orders/refunds/edit/:id", element: protectedElement(<EditRefundPage />) },
      { path: "customers/all", element: protectedElement(<AllCustomersPage />) },
      { path: "customers/add", element: protectedElement(<AddCustomerPage />) },
      { path: "customers/edit/:id", element: protectedElement(<EditCustomerPage />) },
      { path: "customers/groups", element: protectedElement(<GroupsPage />) },
      { path: "customers/groups/add", element: protectedElement(<AddGroupPage />) },
      { path: "customers/groups/edit/:id", element: protectedElement(<EditGroupPage />) },
      { path: "customers/messages/:key?", element: protectedElement(<MessagesPage />) },
      { path: "customers/reviews", element: protectedElement(<ReviewsPage />) },
      { path: "customers/reviews/edit/:id", element: protectedElement(<EditReviewPage />) },
      { path: "marketing/coupons", element: protectedElement(<CouponsPage />) },
      { path: "marketing/coupons/add", element: protectedElement(<AddCouponPage />) },
      { path: "marketing/coupons/edit/:id", element: protectedElement(<EditCouponPage />) },
      { path: "marketing/discounts", element: protectedElement(<DiscountsPage />) },
      { path: "marketing/discounts/add", element: protectedElement(<AddDiscountPage />) },
      { path: "marketing/discounts/edit/:id", element: protectedElement(<EditDiscountPage />) },
      { path: "marketing/banners", element: protectedElement(<BannersPage />) },
      { path: "marketing/banners/add", element: protectedElement(<AddBannerPage />) },
      { path: "marketing/banners/edit/:id", element: protectedElement(<EditBannerPage />) },
      { path: "marketing/campaigns", element: protectedElement(<CampaignsPage />) },
      { path: "marketing/campaigns/add", element: protectedElement(<AddCampaignPage />) },
      { path: "marketing/campaigns/edit/:id", element: protectedElement(<EditCampaignPage />) },
      { path: "reports/sales", element: protectedElement(<SalesReportPage />) },
      { path: "reports/products", element: protectedElement(<ProductsReportPage />) },
      { path: "reports/customers", element: protectedElement(<CustomersReportPage />) },
      { path: "reports/traffic", element: protectedElement(<TrafficReportPage />) },
      { path: "payments/transactions", element: protectedElement(<TransactionsPage />) },
      { path: "payments/transactions/:id", element: protectedElement(<TransactionDetailPage />) },
      { path: "payments/gateways", element: protectedElement(<GatewaysPage />) },
      { path: "payments/gateways/add", element: protectedElement(<AddGatewayPage />) },
      { path: "payments/gateways/edit/:id", element: protectedElement(<EditGatewayPage />) },
      { path: "sourcing/requests", element: protectedElement(<RequestsPage />) },
      { path: "sourcing/requests/:id", element: protectedElement(<RequestPage />) },
      { path: "sourcing/providers", element: protectedElement(<ProvidersPage />) },
      { path: "sourcing/find", element: protectedElement(<FindProductsPage />) },
      { path: "sourcing/find/:id", element: protectedElement(<FoundProductPage />) },
      { path: "sourcing/providers/add", element: protectedElement(<AddProviderPage />) },
      { path: "sourcing/providers/edit/:id", element: protectedElement(<EditProviderPage />) },
      { path: "payments/payouts", element: protectedElement(<PayoutsPage />) },
      { path: "payments/payouts/add", element: protectedElement(<AddPayoutPage />) },
      { path: "payments/payouts/edit/:id", element: protectedElement(<EditPayoutPage />) },
      { path: "settings/general", element: protectedElement(<GeneralSettingsPage />) },
      { path: "settings/shipping", element: protectedElement(<ShippingSettingsPage />) },
      { path: "settings/tax", element: protectedElement(<TaxSettingsPage />) },
      { path: "settings/users", element: protectedElement(<UsersRolesPage />) },
      { path: "settings/users/add", element: protectedElement(<AddUserPage />) },
      { path: "settings/users/edit/:id", element: protectedElement(<EditUserPage />) },
      { path: "settings/store", element: protectedElement(<StoreSettingsPage />) },
    ],
  },
  {
    path: "*",
    element: <Navigate to="/dashboard" replace />,
  },
]);

const Router = () => <RouterProvider router={router} />;

export default Router;
