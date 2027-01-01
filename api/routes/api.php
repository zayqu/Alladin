<?php

use App\Http\Controllers\AdminBackupController;
use App\Http\Controllers\AdminBannerController;
use App\Http\Controllers\AdminBannerImportController;
use App\Http\Controllers\AdminBrandImportController;
use App\Http\Controllers\AdminCampaignController;
use App\Http\Controllers\AdminCategoryImportController;
use App\Http\Controllers\AdminConversationController;
use App\Http\Controllers\AdminCouponController;
use App\Http\Controllers\AdminCouponImportController;
use App\Http\Controllers\AdminCustomerController;
use App\Http\Controllers\AdminCustomerGroupController;
use App\Http\Controllers\AdminCustomerGroupImportController;
use App\Http\Controllers\AdminCustomerImportController;
use App\Http\Controllers\AdminDashboardController;
use App\Http\Controllers\AdminGatewayController;
use App\Http\Controllers\AdminMarketingDiscountController;
use App\Http\Controllers\AdminMarketingDiscountImportController;
use App\Http\Controllers\AdminMediaController;
use App\Http\Controllers\AdminPaymentController;
use App\Http\Controllers\AdminPayoutController;
use App\Http\Controllers\AdminPermissionController;
use App\Http\Controllers\AdminProductAttributeController;
use App\Http\Controllers\AdminProductImportController;
use App\Http\Controllers\AdminPurchaseOrderController;
use App\Http\Controllers\AdminQuoteRequestController;
use App\Http\Controllers\AdminReportController;
use App\Http\Controllers\AdminReturnController;
use App\Http\Controllers\AdminReviewController;
use App\Http\Controllers\AdminSourcingProductController;
use App\Http\Controllers\AdminSourcingProviderController;
use App\Http\Controllers\AdminStoreSettingController;
use App\Http\Controllers\AdminSupplierController;
use App\Http\Controllers\AdminSupplierImportController;
use App\Http\Controllers\AdminTaxRuleController;
use App\Http\Controllers\AdminUserController;
use App\Http\Controllers\AdminWarehouseController;
use App\Http\Controllers\AdminWarehouseImportController;
use App\Http\Controllers\AgentJobController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\BrandController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\CheckoutController;
use App\Http\Controllers\ConversationController;
use App\Http\Controllers\CurrencyController;
use App\Http\Controllers\CustomerController;
use App\Http\Controllers\HandoverController;
use App\Http\Controllers\NoticeController;
use App\Http\Controllers\OrderAdminController;
use App\Http\Controllers\OrderPaymentController;
use App\Http\Controllers\OrderProblemController;
use App\Http\Controllers\PaymentProofController;
use App\Http\Controllers\PhotoSearchController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ProductImageController;
use App\Http\Controllers\QuoteRequestController;
use App\Http\Controllers\ShippingAgentController;
use App\Http\Controllers\ShippingLocationController;
use App\Http\Controllers\ShippingQuoteController;
use App\Http\Controllers\StorefrontBannerController;
use App\Http\Controllers\StorefrontMediaController;
use App\Http\Controllers\StorefrontStoreController;
use App\Http\Middleware\EnsureAdmin;
use App\Http\Middleware\EnsureAdminPermission;
use App\Http\Middleware\EnsureShippingAgent;
use App\Http\Middleware\MaybeAuthenticateSanctum;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::post('/logout', function (Request $request) {
    $request->user()?->currentAccessToken()?->delete();

    return response()->json(['message' => 'Logged out']);
})->middleware('auth:sanctum');

Route::prefix('v1')->group(function () {

    // ── Auth ──────────────────────────────────────────────────────────────────
    Route::middleware('throttle:sign-in')->group(function () {
        Route::post('admin/adminSignin', [AuthController::class, 'adminSignin']);
        Route::post('signinCustomer', [AuthController::class, 'signinCustomer']);
        Route::post('signupCustomer', [AuthController::class, 'signupCustomer']);
        Route::post('forgotPassword', [AuthController::class, 'forgotPassword']);
        Route::post('resetPassword', [AuthController::class, 'resetPassword']);
    });

    Route::middleware('auth:sanctum')->get('me', [AuthController::class, 'me']);

    // ── Storefront — public ───────────────────────────────────────────────────
    Route::get('getActiveCurrencies', [CurrencyController::class, 'getActiveCurrencies']);

    Route::get('getProductsPublic', [ProductController::class, 'getProductsPublic']);
    Route::get('getPhotoCodesPublic', [PhotoSearchController::class, 'codes']);
    Route::get('getProductPublic/{identifier}', [ProductController::class, 'getProductPublic']);

    Route::get('getCategoriesPublic', [CategoryController::class, 'getCategoriesPublic']);
    Route::get('getBrandsPublic', [BrandController::class, 'getBrandsPublic']);
    Route::get('getBannersPublic', [StorefrontBannerController::class, 'getBannersPublic']);
    Route::get('storefront/page', [StorefrontStoreController::class, 'page']);
    Route::get('storefront/sitemap', [StorefrontStoreController::class, 'sitemap']);
    Route::get('getStoreThemePublic', [StorefrontStoreController::class, 'getStoreThemePublic']);
    Route::get('getReturnsPolicyPublic', [StorefrontStoreController::class, 'getReturnsPolicyPublic']);
    Route::get('getShippingAgentsPublic', [ShippingAgentController::class, 'publicList']);
    Route::get('getTermsPublic', [StorefrontStoreController::class, 'getTermsPublic']);
    Route::get('getPrivacyPolicyPublic', [StorefrontStoreController::class, 'getPrivacyPolicyPublic']);
    Route::get('media/{path}', [StorefrontMediaController::class, 'show'])->where('path', '.*');

    Route::get('getShippingLocationsPublic', [ShippingLocationController::class, 'getShippingLocationsPublic']);

    Route::get('getProductReviews/{identifier}', [ProductController::class, 'getProductReviewsPublic']);

    Route::get('getPaymentMethodsPublic', [CheckoutController::class, 'getPaymentMethodsPublic']);
    Route::get('paypal/return', [OrderPaymentController::class, 'payPalReturn']);
    Route::get('app/payment-done', [OrderPaymentController::class, 'appPaymentDone']);
    Route::post('azampay/callback', [OrderPaymentController::class, 'azamPayCallback']);

    // ── Cart & Checkout — optional Bearer for logged-in customers ────────────
    Route::middleware(MaybeAuthenticateSanctum::class)->group(function () {
        Route::post('getBuyNow', [CheckoutController::class, 'getBuyNow']);
        Route::post('getCart', [CheckoutController::class, 'getOrCreateCart']);
        Route::post('addCartItem', [CheckoutController::class, 'addCartItem']);
        Route::post('updateCartItem', [CheckoutController::class, 'updateCartItem']);
        Route::post('applyCoupon', [CheckoutController::class, 'applyCoupon']);
    });

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('getDeliveryOptions', [CheckoutController::class, 'getDeliveryOptions']);
        Route::post('checkout', [CheckoutController::class, 'checkout']);
        Route::post('orders/{orderId}/pay', [OrderPaymentController::class, 'pay']);
        Route::post('orders/{orderId}/cancel', [OrderPaymentController::class, 'cancel'])->whereNumber('orderId');
        Route::post('orders/{orderId}/paypal/capture', [OrderPaymentController::class, 'capturePayPal']);
    });

    // ── Customer — authenticated ──────────────────────────────────────────────
    Route::prefix('customer')->middleware('auth:sanctum')->group(function () {
        Route::get('getMyOrders', [CustomerController::class, 'getMyOrders']);
        Route::get('getMyOrder/{id}', [CustomerController::class, 'getMyOrder']);
        Route::post('reportProblem/{orderId}', [OrderProblemController::class, 'report'])->whereNumber('orderId');
        Route::post('sendPaymentProof/{orderId}', [PaymentProofController::class, 'send'])->whereNumber('orderId')->middleware('throttle:10,1');
        Route::get('getConversations', [ConversationController::class, 'index']);
        Route::get('getUnreadMessages', [ConversationController::class, 'unread']);
        Route::get('getConversation/{topic}', [ConversationController::class, 'show'])->where('topic', 'general|[0-9]{1,12}|request-[0-9]{1,12}');
        Route::post('sendMessage/{topic}', [ConversationController::class, 'send'])->where('topic', 'general|[0-9]{1,12}|request-[0-9]{1,12}')->middleware('throttle:20,1');
        Route::get('getMessageFile/{id}', [ConversationController::class, 'file'])->whereNumber('id');
        Route::get('getNotices', [NoticeController::class, 'index']);
        Route::post('readNotices', [NoticeController::class, 'read']);
        Route::get('getNoticeSettings', [NoticeController::class, 'settings']);
        Route::put('updateNoticeSettings', [NoticeController::class, 'updateSettings']);
        Route::post('addPushDevice', [NoticeController::class, 'addDevice'])->middleware('throttle:20,1');
        Route::post('removePushDevice', [NoticeController::class, 'removeDevice']);
        Route::get('getQuoteRequests', [QuoteRequestController::class, 'index']);
        Route::get('getQuoteRequest/{id}', [QuoteRequestController::class, 'show'])->whereNumber('id');
        Route::post('addQuoteRequest', [QuoteRequestController::class, 'store'])->middleware('throttle:10,1');
        Route::post('answerQuote/{id}', [QuoteRequestController::class, 'answer'])->whereNumber('id')->middleware('throttle:10,1');
        Route::post('closeQuoteRequest/{id}', [QuoteRequestController::class, 'close'])->whereNumber('id');
        Route::get('getHandoverFile/{id}', [HandoverController::class, 'customerFile'])->whereNumber('id');
        Route::get('getRequestPhoto/{id}', [QuoteRequestController::class, 'photo'])->whereNumber('id');
        Route::get('getQuotePhoto/{id}', [QuoteRequestController::class, 'quotePhoto'])->whereNumber('id');
        Route::post('answerShippingQuote/{orderId}', [ShippingQuoteController::class, 'answer'])->whereNumber('orderId');
        Route::post('useOwnAgent/{orderId}', [ShippingQuoteController::class, 'ownAgent'])->whereNumber('orderId');
        Route::put('updateProfile', [CustomerController::class, 'updateProfile']);
        Route::put('changePassword', [CustomerController::class, 'changePassword']);
        Route::get('getWishlist', [CustomerController::class, 'getWishlist']);
        Route::post('addToWishlist', [CustomerController::class, 'addToWishlist']);
        Route::delete('removeFromWishlist/{productId}', [CustomerController::class, 'removeFromWishlist']);
        Route::post('addReview', [CustomerController::class, 'addReview']);
        Route::post('acceptPrivacyPolicy', [CustomerController::class, 'acceptPrivacyPolicy']);
        Route::post('deleteAccount', [CustomerController::class, 'deleteAccount']);
    });

    // ── Shipping agents ───────────────────────────────────────────────────────
    Route::prefix('agent')->middleware(['auth:sanctum', EnsureShippingAgent::class])->group(function () {
        Route::get('getJobs', [AgentJobController::class, 'index']);
        Route::get('getJob/{id}', [AgentJobController::class, 'show'])->whereNumber('id');
        Route::post('offerPrice/{id}', [AgentJobController::class, 'offer'])->whereNumber('id');
        Route::post('refuseJob/{id}', [AgentJobController::class, 'refuse'])->whereNumber('id');
        Route::post('goodsReceived/{id}', [AgentJobController::class, 'received'])->whereNumber('id');
        Route::post('updatePlace/{id}', [AgentJobController::class, 'place'])->whereNumber('id');
        Route::post('goodsDelivered/{id}', [AgentJobController::class, 'delivered'])->whereNumber('id');
        Route::post('addHandoverFiles/{id}', [AgentJobController::class, 'addFiles'])->whereNumber('id');
        Route::get('getHandoverFile/{id}', [AgentJobController::class, 'file'])->whereNumber('id');
        Route::post('signOut', [AuthController::class, 'adminLogout']);
    });

    // ── Admin ─────────────────────────────────────────────────────────────────
    Route::prefix('admin')->middleware(['auth:sanctum', EnsureAdmin::class, EnsureAdminPermission::class])->group(function () {

        // Permissions (getMyPermissions skips permission middleware via OPEN list)
        Route::get('getMyPermissions', [AdminPermissionController::class, 'getMyPermissions']);
        Route::get('getPermissionCatalog', [AdminPermissionController::class, 'getPermissionCatalog']);
        Route::get('getUserRights/{userId}', [AdminPermissionController::class, 'getUserRights']);
        Route::put('updateUserRights/{userId}', [AdminPermissionController::class, 'updateUserRights']);

        // Dashboard
        Route::get('getDashboardStats', [AdminDashboardController::class, 'getDashboardStats']);

        Route::post('adminLogout', [AuthController::class, 'adminLogout']);
        Route::put('changeMyPassword', [AuthController::class, 'changeMyPassword']);

        // Store identity & behaviour (admin-managed)
        Route::get('getStoreSettings', [AdminStoreSettingController::class, 'getStoreSettings']);
        Route::put('updateStoreSettings', [AdminStoreSettingController::class, 'updateStoreSettings']);
        Route::get('getBackups', [AdminBackupController::class, 'getBackups']);
        Route::get('downloadBackup/{name}', [AdminBackupController::class, 'downloadBackup']);
        Route::middleware('throttle:6,1')->group(function () {
            Route::post('setBackupPassword', [AdminBackupController::class, 'setBackupPassword']);
            Route::post('makeBackup', [AdminBackupController::class, 'makeBackup']);
        });

        // Currencies
        Route::get('getCurrencies', [CurrencyController::class, 'getCurrencies']);
        Route::post('addCurrency', [CurrencyController::class, 'addCurrency']);
        Route::put('updateCurrency/{id}', [CurrencyController::class, 'updateCurrency']);
        Route::delete('deleteCurrency/{id}', [CurrencyController::class, 'deleteCurrency']);
        Route::post('refreshRates', [CurrencyController::class, 'refreshRates']);
        Route::post('setDefaultCurrency', [CurrencyController::class, 'setDefaultCurrency']);

        // Categories
        Route::get('getCategories', [CategoryController::class, 'getCategories']);
        Route::post('addCategory', [CategoryController::class, 'addCategory']);
        Route::post('importCategoriesBatch', [AdminCategoryImportController::class, 'importBatch']);
        Route::put('updateCategory/{id}', [CategoryController::class, 'updateCategory']);
        Route::delete('deleteCategory/{id}', [CategoryController::class, 'deleteCategory']);
        Route::post('deleteCategoriesBatch', [CategoryController::class, 'deleteCategoriesBatch']);

        // Brands
        Route::get('getBrands', [BrandController::class, 'getBrands']);
        Route::post('addBrand', [BrandController::class, 'addBrand']);
        Route::post('importBrandsBatch', [AdminBrandImportController::class, 'importBatch']);
        Route::put('updateBrand/{id}', [BrandController::class, 'updateBrand']);
        Route::delete('deleteBrand/{id}', [BrandController::class, 'deleteBrand']);
        Route::post('deleteBrandsBatch', [BrandController::class, 'deleteBrandsBatch']);

        // Products
        Route::get('getProducts', [ProductController::class, 'getProducts']);
        Route::get('getProduct/{id}', [ProductController::class, 'getProduct']);
        Route::post('addProduct', [ProductController::class, 'addProduct']);
        Route::post('importProductsBatch', [AdminProductImportController::class, 'importBatch']);
        Route::put('updateProduct/{id}', [ProductController::class, 'updateProduct']);
        Route::delete('deleteProduct/{id}', [ProductController::class, 'deleteProduct']);
        Route::post('deleteProductsBatch', [ProductController::class, 'deleteProductsBatch']);

        // Product images
        Route::post('uploadProductImage', [ProductImageController::class, 'uploadProductImage']);
        Route::post('addProductImageUrls', [ProductImageController::class, 'addProductImageUrls']);
        Route::post('uploadMediaImage', [AdminMediaController::class, 'uploadMediaImage']);
        Route::delete('deleteProductImage/{id}', [ProductImageController::class, 'deleteProductImage']);
        Route::put('setProductImagePrimary/{id}', [ProductImageController::class, 'setProductImagePrimary']);
        Route::put('setProductImageColor/{id}', [ProductImageController::class, 'setProductImageColor']);

        // Search by photo
        Route::get('getPhotosToRead', [PhotoSearchController::class, 'toRead']);
        Route::post('savePhotoCode', [PhotoSearchController::class, 'save']);

        // Product attributes (catalogue metadata)
        Route::get('getProductAttributes', [AdminProductAttributeController::class, 'getAttributes']);
        Route::get('getProductAttribute/{id}', [AdminProductAttributeController::class, 'getAttribute']);
        Route::post('addProductAttribute', [AdminProductAttributeController::class, 'addAttribute']);
        Route::put('updateProductAttribute/{id}', [AdminProductAttributeController::class, 'updateAttribute']);
        Route::delete('deleteProductAttribute/{id}', [AdminProductAttributeController::class, 'deleteAttribute']);
        Route::post('setProductAttributeValue', [AdminProductAttributeController::class, 'setProductAttributeValue']);

        // Shipping locations
        Route::get('getShippingLocations', [ShippingLocationController::class, 'getShippingLocations']);
        Route::post('addShippingLocation', [ShippingLocationController::class, 'addShippingLocation']);
        Route::put('updateShippingLocation/{id}', [ShippingLocationController::class, 'updateShippingLocation']);
        Route::delete('deleteShippingLocation/{id}', [ShippingLocationController::class, 'deleteShippingLocation']);

        // Inventory — warehouses, suppliers, purchase orders
        Route::get('getWarehouses', [AdminWarehouseController::class, 'getWarehouses']);
        Route::get('getWarehouse/{id}', [AdminWarehouseController::class, 'getWarehouse']);
        Route::post('addWarehouse', [AdminWarehouseController::class, 'addWarehouse']);
        Route::post('importWarehousesBatch', [AdminWarehouseImportController::class, 'importBatch']);
        Route::put('updateWarehouse/{id}', [AdminWarehouseController::class, 'updateWarehouse']);
        Route::delete('deleteWarehouse/{id}', [AdminWarehouseController::class, 'deleteWarehouse']);
        Route::post('deleteWarehousesBatch', [AdminWarehouseController::class, 'deleteWarehousesBatch']);
        Route::get('getWarehouseStock/{warehouseId}', [AdminWarehouseController::class, 'getWarehouseStock']);
        Route::put('putWarehouseStock', [AdminWarehouseController::class, 'putWarehouseStock']);

        Route::get('getSuppliers', [AdminSupplierController::class, 'getSuppliers']);
        Route::get('getSupplier/{id}', [AdminSupplierController::class, 'getSupplier']);
        Route::post('addSupplier', [AdminSupplierController::class, 'addSupplier']);
        Route::post('importSuppliersBatch', [AdminSupplierImportController::class, 'importBatch']);
        Route::put('updateSupplier/{id}', [AdminSupplierController::class, 'updateSupplier']);
        Route::delete('deleteSupplier/{id}', [AdminSupplierController::class, 'deleteSupplier']);
        Route::post('deleteSuppliersBatch', [AdminSupplierController::class, 'deleteSuppliersBatch']);

        Route::get('getPurchaseOrders', [AdminPurchaseOrderController::class, 'getPurchaseOrders']);
        Route::get('getPurchaseOrder/{id}', [AdminPurchaseOrderController::class, 'getPurchaseOrder']);
        Route::post('addPurchaseOrder', [AdminPurchaseOrderController::class, 'addPurchaseOrder']);
        Route::put('updatePurchaseOrder/{id}', [AdminPurchaseOrderController::class, 'updatePurchaseOrder']);
        Route::post('receivePurchaseOrder/{id}', [AdminPurchaseOrderController::class, 'receivePurchaseOrder'])->whereNumber('id');
        Route::post('endPurchaseOrder/{id}', [AdminPurchaseOrderController::class, 'endPurchaseOrder'])->whereNumber('id');
        Route::delete('deletePurchaseOrder/{id}', [AdminPurchaseOrderController::class, 'deletePurchaseOrder']);
        Route::post('deletePurchaseOrdersBatch', [AdminPurchaseOrderController::class, 'deletePurchaseOrdersBatch']);

        // Orders
        Route::get('getOrders', [OrderAdminController::class, 'getOrders']);
        Route::get('getOrder/{id}', [OrderAdminController::class, 'getOrder']);
        Route::post('updateOrderShipment/{id}', [OrderAdminController::class, 'updateOrderShipment']);
        Route::get('getShippingAgents', [ShippingAgentController::class, 'index']);
        Route::post('saveShippingAgent', [ShippingAgentController::class, 'save']);
        Route::delete('deleteShippingAgent/{id}', [ShippingAgentController::class, 'destroy'])->whereNumber('id');
        Route::post('askShippingAgents/{orderId}', [ShippingAgentController::class, 'ask'])->whereNumber('orderId');
        Route::post('chooseShippingAgent/{orderId}', [ShippingAgentController::class, 'choose'])->whereNumber('orderId');
        Route::post('sendShippingQuote/{orderId}', [ShippingQuoteController::class, 'offer'])->whereNumber('orderId');
        Route::post('markShippingPaid/{orderId}', [ShippingQuoteController::class, 'paid'])->whereNumber('orderId');
        Route::post('withdrawShippingQuote/{orderId}', [ShippingQuoteController::class, 'withdraw'])->whereNumber('orderId');
        Route::get('getQuoteRequests', [AdminQuoteRequestController::class, 'index']);
        Route::get('getQuoteRequest/{id}', [AdminQuoteRequestController::class, 'show'])->whereNumber('id');
        Route::post('sendQuote/{id}', [AdminQuoteRequestController::class, 'offer'])->whereNumber('id');
        Route::post('withdrawQuote/{id}', [AdminQuoteRequestController::class, 'withdraw'])->whereNumber('id');
        Route::post('closeQuoteRequest/{id}', [AdminQuoteRequestController::class, 'close'])->whereNumber('id');
        Route::get('getRequestPhoto/{id}', [AdminQuoteRequestController::class, 'photo'])->whereNumber('id');
        Route::get('getQuotePhoto/{id}', [AdminQuoteRequestController::class, 'quotePhoto'])->whereNumber('id');
        Route::get('getConversations', [AdminConversationController::class, 'index']);
        Route::get('getConversation/{key}', [AdminConversationController::class, 'show'])->where('key', '(order|customer|request)-[0-9]{1,12}');
        Route::post('sendMessage/{key}', [AdminConversationController::class, 'send'])->where('key', '(order|customer|request)-[0-9]{1,12}');
        Route::post('closeConversation/{key}', [AdminConversationController::class, 'done'])->where('key', '(order|customer|request)-[0-9]{1,12}');
        Route::get('getMessageFile/{id}', [AdminConversationController::class, 'file'])->whereNumber('id');
        Route::post('addHandoverFiles/{orderId}', [HandoverController::class, 'add'])->whereNumber('orderId');
        Route::post('removeHandoverFile/{id}', [HandoverController::class, 'remove'])->whereNumber('id');
        Route::get('getHandoverFile/{id}', [HandoverController::class, 'staffFile'])->whereNumber('id');
        Route::get('getPaymentProofFile/{id}', [PaymentProofController::class, 'file'])->whereNumber('id');
        Route::post('rejectPaymentProof/{id}', [PaymentProofController::class, 'reject'])->whereNumber('id');
        Route::post('markPaymentPaid/{id}', [OrderAdminController::class, 'markPaymentPaid']);
        Route::put('updateOrderPaymentStatus/{id}', [OrderAdminController::class, 'updatePaymentStatus']);
        Route::post('recordOrderMoney/{id}', [OrderAdminController::class, 'moneyArrived'])->whereNumber('id');
        Route::post('recordOrderMoneyBack/{id}', [OrderAdminController::class, 'moneyWentBack'])->whereNumber('id');
        Route::put('updateOrderStatus/{id}', [OrderAdminController::class, 'updateOrderStatus']);
        Route::post('confirmOrderGoods/{id}', [OrderAdminController::class, 'confirmGoods'])->whereNumber('id');
        Route::post('takeOrderStock/{id}', [OrderAdminController::class, 'takeOrderStock'])->whereNumber('id');
        Route::post('sendOrderEmail/{id}', [OrderAdminController::class, 'sendOrderEmail'])->whereNumber('id');
        Route::post('sendLateEmails', [OrderAdminController::class, 'sendLateEmails']);

        // Customers
        Route::get('getCustomers', [AdminCustomerController::class, 'getCustomers']);
        Route::get('getCustomer/{id}', [AdminCustomerController::class, 'getCustomer']);
        Route::post('addCustomer', [AdminCustomerController::class, 'addCustomer']);
        Route::post('importCustomersBatch', [AdminCustomerImportController::class, 'importBatch']);
        Route::put('updateCustomer/{id}', [AdminCustomerController::class, 'updateCustomer']);
        Route::delete('deleteCustomer/{id}', [AdminCustomerController::class, 'deleteCustomer']);
        Route::post('deleteCustomersBatch', [AdminCustomerController::class, 'deleteCustomersBatch']);

        // Customer groups (pricing segments)
        Route::get('getCustomerGroups', [AdminCustomerGroupController::class, 'getGroups']);
        Route::get('getCustomerGroup/{id}', [AdminCustomerGroupController::class, 'getGroup']);
        Route::post('addCustomerGroup', [AdminCustomerGroupController::class, 'addGroup']);
        Route::post('importCustomerGroupsBatch', [AdminCustomerGroupImportController::class, 'importBatch']);
        Route::put('updateCustomerGroup/{id}', [AdminCustomerGroupController::class, 'updateGroup']);
        Route::delete('deleteCustomerGroup/{id}', [AdminCustomerGroupController::class, 'deleteGroup']);
        Route::post('deleteCustomerGroupsBatch', [AdminCustomerGroupController::class, 'deleteCustomerGroupsBatch']);

        // Coupons
        Route::get('getCoupons', [AdminCouponController::class, 'getCoupons']);
        Route::post('addCoupon', [AdminCouponController::class, 'addCoupon']);
        Route::post('importCouponsBatch', [AdminCouponImportController::class, 'importBatch']);
        Route::put('updateCoupon/{id}', [AdminCouponController::class, 'updateCoupon']);
        Route::delete('deleteCoupon/{id}', [AdminCouponController::class, 'deleteCoupon']);
        Route::post('deleteCouponsBatch', [AdminCouponController::class, 'deleteCouponsBatch']);

        // Marketing — stackable discounts, banners, campaigns
        Route::get('getMarketingDiscounts', [AdminMarketingDiscountController::class, 'getDiscounts']);
        Route::get('getMarketingDiscount/{id}', [AdminMarketingDiscountController::class, 'getDiscount']);
        Route::post('addMarketingDiscount', [AdminMarketingDiscountController::class, 'addDiscount']);
        Route::post('importMarketingDiscountsBatch', [AdminMarketingDiscountImportController::class, 'importBatch']);
        Route::put('updateMarketingDiscount/{id}', [AdminMarketingDiscountController::class, 'updateDiscount']);
        Route::delete('deleteMarketingDiscount/{id}', [AdminMarketingDiscountController::class, 'deleteDiscount']);
        Route::post('deleteMarketingDiscountsBatch', [AdminMarketingDiscountController::class, 'deleteDiscountsBatch']);

        Route::get('getBanners', [AdminBannerController::class, 'getBanners']);
        Route::get('getBanner/{id}', [AdminBannerController::class, 'getBanner']);
        Route::post('addBanner', [AdminBannerController::class, 'addBanner']);
        Route::post('importBannersBatch', [AdminBannerImportController::class, 'importBatch']);
        Route::post('uploadBannerImage', [AdminBannerController::class, 'uploadBannerImage']);
        Route::put('updateBanner/{id}', [AdminBannerController::class, 'updateBanner']);
        Route::delete('deleteBanner/{id}', [AdminBannerController::class, 'deleteBanner']);
        Route::post('deleteBannersBatch', [AdminBannerController::class, 'deleteBannersBatch']);

        Route::get('getCampaigns', [AdminCampaignController::class, 'getCampaigns']);
        Route::get('getCampaign/{id}', [AdminCampaignController::class, 'getCampaign']);
        Route::post('addCampaign', [AdminCampaignController::class, 'addCampaign']);
        Route::put('updateCampaign/{id}', [AdminCampaignController::class, 'updateCampaign']);
        Route::delete('deleteCampaign/{id}', [AdminCampaignController::class, 'deleteCampaign']);
        Route::post('deleteCampaignsBatch', [AdminCampaignController::class, 'deleteCampaignsBatch']);

        // Tax rules (jurisdictions / rates)
        Route::get('getTaxRules', [AdminTaxRuleController::class, 'getTaxRules']);
        Route::get('getTaxRule/{id}', [AdminTaxRuleController::class, 'getTaxRule']);
        Route::post('addTaxRule', [AdminTaxRuleController::class, 'addTaxRule']);
        Route::put('updateTaxRule/{id}', [AdminTaxRuleController::class, 'updateTaxRule']);
        Route::delete('deleteTaxRule/{id}', [AdminTaxRuleController::class, 'deleteTaxRule']);

        // Reviews
        Route::get('getReviews', [AdminReviewController::class, 'getReviews']);
        Route::get('getReview/{id}', [AdminReviewController::class, 'getReview']);
        Route::put('updateReview/{id}', [AdminReviewController::class, 'updateReview']);
        Route::post('approveReview/{id}', [AdminReviewController::class, 'approveReview']);
        Route::delete('deleteReview/{id}', [AdminReviewController::class, 'deleteReview']);
        Route::post('deleteReviewsBatch', [AdminReviewController::class, 'deleteReviewsBatch']);

        // Admin panel users (staff / managers)
        Route::get('getPanelRoles', [AdminUserController::class, 'getPanelRoles']);
        Route::get('getAdminUsers', [AdminUserController::class, 'getAdminUsers']);
        Route::get('getAdminUser/{id}', [AdminUserController::class, 'getAdminUser']);
        Route::post('addAdminUser', [AdminUserController::class, 'addAdminUser']);
        Route::put('updateAdminUser/{id}', [AdminUserController::class, 'updateAdminUser']);
        Route::delete('deleteAdminUser/{id}', [AdminUserController::class, 'deleteAdminUser']);

        // Payments (transactions)
        Route::get('getPayments', [AdminPaymentController::class, 'getPayments']);
        Route::get('getPayment/{id}', [AdminPaymentController::class, 'getPayment']);
        Route::post('refundPayment/{id}', [AdminPaymentController::class, 'refundPayment']);

        // Reports (aggregate analytics)
        Route::get('getSalesReport', [AdminReportController::class, 'getSalesReport']);
        Route::get('getProductsReport', [AdminReportController::class, 'getProductsReport']);
        Route::get('getCustomersReport', [AdminReportController::class, 'getCustomersReport']);
        Route::get('getTrafficReport', [AdminReportController::class, 'getTrafficReport']);

        // Payment gateways (control which methods checkout offers; provider keys stay in env)
        Route::get('getGateways', [AdminGatewayController::class, 'getGateways']);
        Route::get('getGateway/{id}', [AdminGatewayController::class, 'getGateway']);
        Route::post('addGateway', [AdminGatewayController::class, 'addGateway']);
        Route::put('updateGateway/{id}', [AdminGatewayController::class, 'updateGateway']);
        Route::delete('deleteGateway/{id}', [AdminGatewayController::class, 'deleteGateway']);

        // Sourcing providers
        Route::get('getSourcingProviders', [AdminSourcingProviderController::class, 'getSourcingProviders']);
        Route::get('getSourcingProvider/{id}', [AdminSourcingProviderController::class, 'getSourcingProvider']);
        Route::post('addSourcingProvider', [AdminSourcingProviderController::class, 'addSourcingProvider']);
        Route::put('updateSourcingProvider/{id}', [AdminSourcingProviderController::class, 'updateSourcingProvider']);
        Route::post('testSourcingProvider/{id}', [AdminSourcingProviderController::class, 'testSourcingProvider'])->middleware('throttle:10,1');
        Route::delete('deleteSourcingProvider/{id}', [AdminSourcingProviderController::class, 'deleteSourcingProvider']);
        Route::middleware('throttle:60,1')->group(function () {
            Route::get('searchSourcingProducts', [AdminSourcingProductController::class, 'searchSourcingProducts']);
            Route::get('getSourcingProduct', [AdminSourcingProductController::class, 'getSourcingProduct']);
            Route::get('getSourcingShipping', [AdminSourcingProductController::class, 'getSourcingShipping']);
            Route::post('addSourcingProduct', [AdminSourcingProductController::class, 'addSourcingProduct']);
        });

        // Payout records
        Route::get('getPayouts', [AdminPayoutController::class, 'getPayouts']);
        Route::get('getPayout/{id}', [AdminPayoutController::class, 'getPayout']);
        Route::post('addPayout', [AdminPayoutController::class, 'addPayout']);
        Route::put('updatePayout/{id}', [AdminPayoutController::class, 'updatePayout']);
        Route::delete('deletePayout/{id}', [AdminPayoutController::class, 'deletePayout']);

        // Order returns (RMA)
        Route::get('getReturns', [AdminReturnController::class, 'getReturns']);
        Route::get('getReturn/{id}', [AdminReturnController::class, 'getReturn']);
        Route::post('addReturn', [AdminReturnController::class, 'addReturn']);
        Route::put('updateReturn/{id}', [AdminReturnController::class, 'updateReturn']);
        Route::delete('deleteReturn/{id}', [AdminReturnController::class, 'deleteReturn']);
    });
});
