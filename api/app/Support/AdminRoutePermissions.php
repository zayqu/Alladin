<?php

namespace App\Support;

use Illuminate\Http\Request;

/**
 * Maps admin API routes to submenu code + action for permission checks.
 * Keys are the URI segment after /api/v1/admin/ (before query string).
 */
final class AdminRoutePermissions
{
    /** @var array<string, array{0: string, 1: string}> */
    private const MAP = [
        // Dashboard & store
        'getDashboardStats' => ['dashboard', 'view'],
        'getStoreSettings' => ['set-general', 'view'],
        'updateStoreSettings' => ['set-general', 'edit'],
        'getBackups' => ['set-general', 'view'],
        'downloadBackup' => ['set-general', 'view'],
        'setBackupPassword' => ['set-general', 'edit'],
        'makeBackup' => ['set-general', 'edit'],
        'getCurrencies' => ['set-general', 'view'],
        'addCurrency' => ['set-general', 'add'],
        'updateCurrency' => ['set-general', 'edit'],
        'deleteCurrency' => ['set-general', 'delete'],
        'refreshRates' => ['set-general', 'edit'],
        'setDefaultCurrency' => ['set-general', 'edit'],

        // Categories
        'getCategories' => ['cat-categories', 'view'],
        'addCategory' => ['cat-categories', 'add'],
        'importCategoriesBatch' => ['cat-categories', 'add'],
        'updateCategory' => ['cat-categories', 'edit'],
        'deleteCategory' => ['cat-categories', 'delete'],
        'deleteCategoriesBatch' => ['cat-categories', 'delete'],

        // Brands
        'getBrands' => ['cat-brands', 'view'],
        'addBrand' => ['cat-brands', 'add'],
        'importBrandsBatch' => ['cat-brands', 'add'],
        'updateBrand' => ['cat-brands', 'edit'],
        'deleteBrand' => ['cat-brands', 'delete'],
        'deleteBrandsBatch' => ['cat-brands', 'delete'],

        // Products
        'getProducts' => ['cat-products', 'view'],
        'getProduct' => ['cat-products', 'view'],
        'addProduct' => ['cat-products', 'add'],
        'updateProduct' => ['cat-products', 'edit'],
        'deleteProduct' => ['cat-products', 'delete'],
        'deleteProductsBatch' => ['cat-products', 'delete'],
        'importProductsBatch' => ['cat-products', 'add'],
        'uploadProductImage' => ['cat-products', 'edit'],
        'addProductImageUrls' => ['cat-products', 'edit'],
        'deleteProductImage' => ['cat-products', 'edit'],
        'setProductImagePrimary' => ['cat-products', 'edit'],
        'setProductImageColor' => ['cat-products', 'edit'],
        'uploadMediaImage' => ['cat-products', 'edit'],
        'getPhotosToRead' => ['cat-products', 'edit'],
        'savePhotoCode' => ['cat-products', 'edit'],

        // Product attributes (catalogue)
        'getProductAttributes' => ['cat-products', 'view'],
        'getProductAttribute' => ['cat-products', 'view'],
        'addProductAttribute' => ['cat-products', 'add'],
        'updateProductAttribute' => ['cat-products', 'edit'],
        'deleteProductAttribute' => ['cat-products', 'delete'],
        'setProductAttributeValue' => ['cat-products', 'edit'],

        // Shipping locations
        'getShippingLocations' => ['set-shipping', 'view'],
        'addShippingLocation' => ['set-shipping', 'add'],
        'updateShippingLocation' => ['set-shipping', 'edit'],
        'deleteShippingLocation' => ['set-shipping', 'delete'],

        // Warehouses & stock
        'getWarehouses' => ['inv-warehouses', 'view'],
        'getWarehouse' => ['inv-warehouses', 'view'],
        'addWarehouse' => ['inv-warehouses', 'add'],
        'importWarehousesBatch' => ['inv-warehouses', 'add'],
        'updateWarehouse' => ['inv-warehouses', 'edit'],
        'deleteWarehouse' => ['inv-warehouses', 'delete'],
        'deleteWarehousesBatch' => ['inv-warehouses', 'delete'],
        'getWarehouseStock' => ['inv-stock', 'view'],
        'putWarehouseStock' => ['inv-stock', 'edit'],

        // Suppliers
        'getSuppliers' => ['inv-suppliers', 'view'],
        'getSupplier' => ['inv-suppliers', 'view'],
        'addSupplier' => ['inv-suppliers', 'add'],
        'importSuppliersBatch' => ['inv-suppliers', 'add'],
        'updateSupplier' => ['inv-suppliers', 'edit'],
        'deleteSupplier' => ['inv-suppliers', 'delete'],
        'deleteSuppliersBatch' => ['inv-suppliers', 'delete'],

        // Purchase orders
        'getPurchaseOrders' => ['inv-purchase', 'view'],
        'getPurchaseOrder' => ['inv-purchase', 'view'],
        'addPurchaseOrder' => ['inv-purchase', 'add'],
        'updatePurchaseOrder' => ['inv-purchase', 'edit'],
        'receivePurchaseOrder' => ['inv-purchase', 'edit'],
        'endPurchaseOrder' => ['inv-purchase', 'edit'],
        'deletePurchaseOrder' => ['inv-purchase', 'delete'],
        'deletePurchaseOrdersBatch' => ['inv-purchase', 'delete'],

        // Orders
        'getOrders' => ['ord-all', 'view'],
        'getOrder' => ['ord-all', 'view'],
        'updateOrderShipment' => ['ord-shipping', 'edit'],
        'sendShippingQuote' => ['ord-shipping', 'edit'],
        'getShippingAgents' => ['ord-agents', 'view'],
        'saveShippingAgent' => ['ord-agents', 'edit'],
        'deleteShippingAgent' => ['ord-agents', 'edit'],
        'askShippingAgents' => ['ord-shipping', 'edit'],
        'chooseShippingAgent' => ['ord-shipping', 'edit'],
        'markShippingPaid' => ['ord-shipping', 'edit'],
        'withdrawShippingQuote' => ['ord-shipping', 'edit'],
        'addHandoverFiles' => ['ord-shipping', 'edit'],
        'removeHandoverFile' => ['ord-shipping', 'edit'],
        'getHandoverFile' => ['ord-all', 'view'],
        'getPaymentProofFile' => ['ord-all', 'view'],
        'rejectPaymentProof' => ['ord-all', 'edit'],
        'markPaymentPaid' => ['ord-all', 'edit'],
        'updateOrderPaymentStatus' => ['ord-all', 'edit'],
        'recordOrderMoney' => ['ord-all', 'edit'],
        'recordOrderMoneyBack' => ['ord-all', 'edit'],
        'updateOrderStatus' => ['ord-all', 'edit'],
        'confirmOrderGoods' => ['ord-all', 'edit'],
        'takeOrderStock' => ['ord-all', 'edit'],
        'sendOrderEmail' => ['ord-all', 'edit'],
        'sendLateEmails' => ['ord-all', 'edit'],

        // Messages
        'getConversations' => ['cus-messages', 'view'],
        'getConversation' => ['cus-messages', 'view'],
        'getMessageFile' => ['cus-messages', 'view'],
        'sendMessage' => ['cus-messages', 'edit'],
        'closeConversation' => ['cus-messages', 'edit'],

        // Price requests
        'getQuoteRequests' => ['src-requests', 'view'],
        'getQuoteRequest' => ['src-requests', 'view'],
        'getRequestPhoto' => ['src-requests', 'view'],
        'getQuotePhoto' => ['src-requests', 'view'],
        'sendQuote' => ['src-requests', 'edit'],
        'withdrawQuote' => ['src-requests', 'edit'],
        'closeQuoteRequest' => ['src-requests', 'edit'],

        // Customers
        'getCustomers' => ['cus-list', 'view'],
        'getCustomer' => ['cus-list', 'view'],
        'addCustomer' => ['cus-list', 'add'],
        'importCustomersBatch' => ['cus-list', 'add'],
        'updateCustomer' => ['cus-list', 'edit'],
        'deleteCustomer' => ['cus-list', 'delete'],
        'deleteCustomersBatch' => ['cus-list', 'delete'],

        // Customer groups
        'getCustomerGroups' => ['cus-groups', 'view'],
        'getCustomerGroup' => ['cus-groups', 'view'],
        'addCustomerGroup' => ['cus-groups', 'add'],
        'importCustomerGroupsBatch' => ['cus-groups', 'add'],
        'updateCustomerGroup' => ['cus-groups', 'edit'],
        'deleteCustomerGroup' => ['cus-groups', 'delete'],
        'deleteCustomerGroupsBatch' => ['cus-groups', 'delete'],

        // Coupons
        'getCoupons' => ['mkt-coupons', 'view'],
        'addCoupon' => ['mkt-coupons', 'add'],
        'importCouponsBatch' => ['mkt-coupons', 'add'],
        'updateCoupon' => ['mkt-coupons', 'edit'],
        'deleteCoupon' => ['mkt-coupons', 'delete'],
        'deleteCouponsBatch' => ['mkt-coupons', 'delete'],

        // Marketing discounts / banners / campaigns
        'getMarketingDiscounts' => ['mkt-discounts', 'view'],
        'getMarketingDiscount' => ['mkt-discounts', 'view'],
        'addMarketingDiscount' => ['mkt-discounts', 'add'],
        'importMarketingDiscountsBatch' => ['mkt-discounts', 'add'],
        'updateMarketingDiscount' => ['mkt-discounts', 'edit'],
        'deleteMarketingDiscount' => ['mkt-discounts', 'delete'],
        'deleteMarketingDiscountsBatch' => ['mkt-discounts', 'delete'],
        'getBanners' => ['mkt-banners', 'view'],
        'getBanner' => ['mkt-banners', 'view'],
        'addBanner' => ['mkt-banners', 'add'],
        'importBannersBatch' => ['mkt-banners', 'add'],
        'uploadBannerImage' => ['mkt-banners', 'edit'],
        'updateBanner' => ['mkt-banners', 'edit'],
        'deleteBanner' => ['mkt-banners', 'delete'],
        'deleteBannersBatch' => ['mkt-banners', 'delete'],
        'getCampaigns' => ['mkt-campaigns', 'view'],
        'getCampaign' => ['mkt-campaigns', 'view'],
        'addCampaign' => ['mkt-campaigns', 'add'],
        'updateCampaign' => ['mkt-campaigns', 'edit'],
        'deleteCampaign' => ['mkt-campaigns', 'delete'],
        'deleteCampaignsBatch' => ['mkt-campaigns', 'delete'],

        // Tax
        'getTaxRules' => ['set-tax', 'view'],
        'getTaxRule' => ['set-tax', 'view'],
        'addTaxRule' => ['set-tax', 'add'],
        'updateTaxRule' => ['set-tax', 'edit'],
        'deleteTaxRule' => ['set-tax', 'delete'],

        // Reviews
        'getReviews' => ['cus-reviews', 'view'],
        'getReview' => ['cus-reviews', 'view'],
        'updateReview' => ['cus-reviews', 'edit'],
        'approveReview' => ['cus-reviews', 'edit'],
        'deleteReview' => ['cus-reviews', 'delete'],
        'deleteReviewsBatch' => ['cus-reviews', 'delete'],

        // Panel users
        'getPanelRoles' => ['set-users', 'view'],
        'getAdminUsers' => ['set-users', 'view'],
        'getAdminUser' => ['set-users', 'view'],
        'addAdminUser' => ['set-users', 'add'],
        'updateAdminUser' => ['set-users', 'edit'],
        'deleteAdminUser' => ['set-users', 'delete'],

        // Permissions management
        'getPermissionCatalog' => ['set-users', 'view'],
        'getUserRights' => ['set-users', 'view'],
        'updateUserRights' => ['set-users', 'edit'],

        // Payments
        'getPayments' => ['pay-transactions', 'view'],
        'getPayment' => ['pay-transactions', 'view'],
        'refundPayment' => ['pay-transactions', 'edit'],
        'getGateways' => ['pay-gateways', 'view'],
        'getGateway' => ['pay-gateways', 'view'],
        'addGateway' => ['pay-gateways', 'add'],
        'updateGateway' => ['pay-gateways', 'edit'],
        'deleteGateway' => ['pay-gateways', 'delete'],
        'getPayouts' => ['pay-payouts', 'view'],
        'getPayout' => ['pay-payouts', 'view'],
        'addPayout' => ['pay-payouts', 'add'],
        'updatePayout' => ['pay-payouts', 'edit'],

        // Sourcing providers
        'getSourcingProviders' => ['src-providers', 'view'],
        'getSourcingProvider' => ['src-providers', 'view'],
        'addSourcingProvider' => ['src-providers', 'add'],
        'updateSourcingProvider' => ['src-providers', 'edit'],
        'searchSourcingProducts' => ['src-providers', 'view'],
        'getSourcingProduct' => ['src-providers', 'view'],
        'getSourcingShipping' => ['src-providers', 'view'],
        'addSourcingProduct' => ['cat-products', 'add'],
        'testSourcingProvider' => ['src-providers', 'edit'],
        'deleteSourcingProvider' => ['src-providers', 'delete'],
        'deletePayout' => ['pay-payouts', 'delete'],

        // Reports
        'getSalesReport' => ['rep-sales', 'view'],
        'getProductsReport' => ['rep-products', 'view'],
        'getCustomersReport' => ['rep-customers', 'view'],
        'getTrafficReport' => ['rep-traffic', 'view'],

        // Returns
        'getReturns' => ['ord-returns', 'view'],
        'getReturn' => ['ord-returns', 'view'],
        'addReturn' => ['ord-returns', 'add'],
        'updateReturn' => ['ord-returns', 'edit'],
        'deleteReturn' => ['ord-returns', 'delete'],
    ];

    /** Routes that skip permission checks (always allowed for authenticated panel users). */
    private const OPEN = [
        'adminLogout',
        'getMyPermissions',
        'changeMyPassword',
    ];

    /** @return array{0: string, 1: string}|null */
    public static function resolve(Request $request): ?array
    {
        $segment = self::routeKey($request);
        if ($segment === null || in_array($segment, self::OPEN, true)) {
            return null;
        }

        if (isset(self::MAP[$segment])) {
            return self::MAP[$segment];
        }

        // Parameterized routes: updateCategory/5 → updateCategory
        foreach (self::MAP as $key => $perm) {
            if (str_starts_with($segment, $key.'/') || str_starts_with($segment, $key)) {
                return $perm;
            }
        }

        return null;
    }

    private static function routeKey(Request $request): ?string
    {
        $path = trim($request->path(), '/');
        if (! str_starts_with($path, 'api/v1/admin/')) {
            return null;
        }

        $tail = substr($path, strlen('api/v1/admin/'));
        $parts = explode('/', $tail);

        return $parts[0] !== '' ? $parts[0] : null;
    }
}
