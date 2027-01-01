import React from "react";
import {
  NavigationContainer,
  DarkTheme,
  DefaultTheme,
  useNavigation,
  useNavigationContainerRef,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { View } from "react-native";
import { SafeAreaProvider, initialWindowMetrics } from "react-native-safe-area-context";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import HomeScreen from "../screens/HomeScreen";
import CategoriesScreen from "../screens/CategoriesScreen";
import BrandsScreen from "../screens/BrandsScreen";
import CartScreen from "../screens/CartScreen";
import AccountScreen from "../screens/AccountScreen";
import ProductDetailScreen from "../screens/ProductDetailScreen";
import ProductListScreen from "../screens/ProductListScreen";
import LoginScreen from "../screens/auth/LoginScreen";
import RegisterScreen from "../screens/auth/RegisterScreen";
import ForgotPasswordScreen from "../screens/auth/ForgotPasswordScreen";
import MessagesScreen from "../screens/MessagesScreen";
import ConversationScreen from "../screens/ConversationScreen";
import RequestsScreen from "../screens/RequestsScreen";
import NewRequestScreen from "../screens/NewRequestScreen";
import RequestScreen from "../screens/RequestScreen";
import QuoteScreen from "../screens/QuoteScreen";
import NotificationsScreen from "../screens/NotificationsScreen";
import NoticeSettingsScreen from "../screens/NoticeSettingsScreen";
import ShippingAgentsScreen from "../screens/ShippingAgentsScreen";
import OwnerTextScreen from "../screens/OwnerTextScreen";
import HelpScreen from "../screens/HelpScreen";
import ReportProblemScreen from "../screens/ReportProblemScreen";
import CheckoutScreen from "../screens/CheckoutScreen";
import OrderConfirmScreen from "../screens/OrderConfirmScreen";
import OrdersScreen from "../screens/OrdersScreen";
import AccountOrderDetailScreen from "../screens/AccountOrderDetailScreen";
import WishlistScreen from "../screens/WishlistScreen";
import ProfileScreen from "../screens/ProfileScreen";
import DeleteAccountScreen from "../screens/DeleteAccountScreen";
import PrivacyPolicyScreen from "../screens/PrivacyPolicyScreen";
import { useCartStore } from "../stores/cartStore";
import { useWishlistStore } from "../stores/wishlistStore";
import { useCurrencyStore } from "../stores/currencyStore";
import { useUserStore } from "../stores/userStore";
import { useThemePreferencesStore } from "../stores/themeStore";
import { useStoreThemeStore } from "../stores/storeThemeStore";
import { useAppTheme } from "../hooks/useAppTheme";
import { fontFor } from "../components/Text";
import ToastHost from "../components/ToastHost";
import { linking } from "./linking";
import { onPushTap, registerPhone } from "../utils/push";
import { NOTICES, noticeScreen } from "@shared/notices.js";
import { canSearchByPhoto } from "../utils/photoParts";
import BannerPopup from "../components/shop/BannerPopup";
import ShopTabBar from "../components/shop/ShopTabBar";
import ShopTopBar from "../components/shop/ShopTopBar";
import UpdateNotice from "../components/shop/UpdateNotice";
import { useAppUpdate } from "../hooks/useAppUpdate";
import PrivacyPolicyGate from "../components/shop/PrivacyPolicyGate";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function MainTabs() {
  const { update, postpone } = useAppUpdate();
  const { colors } = useAppTheme();
  const navigation = useNavigation();

  return (
    <>
    <Tab.Navigator
      // The menu itself stands under every page, also those above the tabs: see WithMenu.
      tabBar={() => null}
      screenOptions={{
        // The search finds products, not orders: it is not on the Orders and Account tabs.
        header: ({ navigation: nav, route }) => <ShopTopBar navigation={nav} search={!["OrdersTab", "AccountTab"].includes(route.name)} />,
      }}
    >
      <Tab.Screen name="HomeTab" component={HomeScreen} options={{ title: "Shop" }} />
      {/* The full product list: opened from the Shop page, not from the menu. */}
      <Tab.Screen name="ShopTab" component={ProductListScreen} initialParams={{ title: "All products", tabMode: true }} options={{ title: "All products" }} />
      <Tab.Screen name="CategoriesTab" component={CategoriesScreen} options={{ title: "Categories" }} />
      <Tab.Screen name="CartTab" component={CartScreen} options={{ title: "Cart" }} />
      <Tab.Screen name="OrdersTab" component={OrdersScreen} initialParams={{ tabMode: true }} options={{ title: "Orders" }} />
      <Tab.Screen name="AccountTab" component={AccountScreen} options={{ title: "Account" }} />
    </Tab.Navigator>
    {/* One message at a time: a new version comes first. */}
    {update ? <UpdateNotice colors={colors} update={update} onLater={postpone} /> : (
      <>
        <BannerPopup colors={colors} navigation={navigation} />
        <PrivacyPolicyGate colors={colors} navigation={navigation} />
      </>
    )}
    </>
  );
}

/** All pages with the menu under them. The pages measure their own space, so they leave no second gap for the edge of the phone. */
function WithMenu({ state, navigation, children }) {
  return (
    <View style={{ flex: 1 }}>
      <SafeAreaProvider style={{ flex: 1 }} initialMetrics={PAGE_METRICS}>{children}</SafeAreaProvider>
      <ShopTabBar state={state} navigation={navigation} />
    </View>
  );
}

const PAGE_METRICS = initialWindowMetrics && { ...initialWindowMetrics, insets: { ...initialWindowMetrics.insets, bottom: 0 } };

function MainStack() {
  const { colors } = useAppTheme();

  return (
    <Stack.Navigator
      layout={WithMenu}
      screenOptions={{
        headerTintColor: colors.text,
        headerStyle: { backgroundColor: colors.tabBarBg },
        headerTitleAlign: "center",
        headerTitleStyle: { color: colors.text, fontFamily: fontFor(600), fontSize: 17 },
        headerShadowVisible: false,
        headerBackTitleVisible: false,
      }}
    >
      <Stack.Screen name="Tabs" component={MainTabs} options={{ headerShown: false }} />
      <Stack.Screen name="ProductDetail" component={ProductDetailScreen} options={{ title: "Product" }} />
      <Stack.Screen name="ProductList" component={ProductListScreen} options={{ title: "Products" }} />
      {/* Loaded only when opened: older installed versions do not have the camera part. */}
      {canSearchByPhoto ? <Stack.Screen name="PhotoSearch" getComponent={() => require("../screens/PhotoSearchScreen").default} options={{ title: "Photo search" }} /> : null}
      <Stack.Screen name="Brands" component={BrandsScreen} options={{ title: "All brands" }} />
      <Stack.Screen
        name="Login"
        component={LoginScreen}
        options={{ title: "Sign in", presentation: "modal" }}
      />
      <Stack.Screen
        name="Register"
        component={RegisterScreen}
        options={{ title: "Create account", presentation: "modal" }}
      />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ title: "Reset password", presentation: "modal" }} />
      <Stack.Screen name="Checkout" component={CheckoutScreen} options={{ title: "Checkout" }} />
      <Stack.Screen name="OrderConfirm" component={OrderConfirmScreen} options={{ title: "Confirmation", headerBackVisible: false }} />
      <Stack.Screen name="Orders" component={OrdersScreen} options={{ title: "My orders" }} />
      <Stack.Screen name="AccountOrderDetail" component={AccountOrderDetailScreen} options={{ title: "Order" }} />
      <Stack.Screen name="ReportProblem" component={ReportProblemScreen} options={{ title: "Report a problem" }} />
      <Stack.Screen name="Requests" component={RequestsScreen} options={{ title: "Requests" }} />
      <Stack.Screen name="NewRequest" component={NewRequestScreen} options={{ title: "Ask for a price" }} />
      <Stack.Screen name="Request" component={RequestScreen} options={{ title: "Request" }} />
      <Stack.Screen name="Quote" component={QuoteScreen} options={{ title: "Price" }} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: NOTICES.title }} />
      <Stack.Screen name="NoticeSettings" component={NoticeSettingsScreen} options={{ title: NOTICES.settingsTitle }} />
      <Stack.Screen name="Messages" component={MessagesScreen} options={{ title: "Messages" }} />
      <Stack.Screen name="Conversation" component={ConversationScreen} options={{ title: "Messages" }} />
      <Stack.Screen name="ReturnsPolicy" component={OwnerTextScreen} options={{ title: "Returns" }} />
      <Stack.Screen name="ShippingAgents" component={ShippingAgentsScreen} options={{ title: "Shipping agents" }} />
      <Stack.Screen name="Terms" component={OwnerTextScreen} options={{ title: "Terms" }} />
      <Stack.Screen name="Help" component={HelpScreen} options={{ title: "Help" }} />
      <Stack.Screen name="Wishlist" component={WishlistScreen} options={{ title: "Wishlist" }} />
      <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: "Profile" }} />
      <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} options={{ title: "Delete account" }} />
      <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} options={{ title: "Privacy Policy" }} />
    </Stack.Navigator>
  );
}

export default function RootNavigator() {
  const refreshCart = useCartStore((s) => s.refresh);
  const fetchWishlist = useWishlistStore((s) => s.fetchWishlist);
  const clearWishlist = useWishlistStore((s) => s.clearWishlist);
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const token = useUserStore((s) => s.token);
  const hydrate = useThemePreferencesStore((s) => s.hydrate);
  const { isDark, colors } = useAppTheme();
  const container = useNavigationContainerRef();
  const [ready, setReady] = React.useState(false);

  // A tapped notification opens what it is about.
  React.useEffect(() => (ready ? onPushTap((target) => container.navigate(...noticeScreen(target))) : undefined), [ready, container]);
  React.useEffect(() => { if (token) void registerPhone().catch(() => {}); }, [token]);

  React.useEffect(() => {
    void hydrate();
    void useStoreThemeStore.getState().fetchTheme();
  }, [hydrate]);

  React.useEffect(() => {
    void Promise.resolve(useCurrencyStore.persist.rehydrate())
      .then(() => useCurrencyStore.getState().fetchCurrencies());
  }, []);

  React.useEffect(() => {
    void refreshCart(selectedCurrencyId);
  }, [refreshCart, selectedCurrencyId, token]);

  React.useEffect(() => {
    if (token) void fetchWishlist({ silent: true });
    else clearWishlist();
  }, [token, fetchWishlist, clearWishlist]);

  const navigationTheme = React.useMemo(
    () => ({
      ...(isDark ? DarkTheme : DefaultTheme),
      colors: {
        ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
        primary: colors.accent,
        background: colors.bg,
        card: colors.bgElevated,
        text: colors.text,
        border: colors.border,
        notification: colors.accent,
      },
    }),
    [isDark, colors.accent, colors.bg, colors.bgElevated, colors.text, colors.border]
  );

  return (
    <SafeAreaProvider>
      <NavigationContainer ref={container} onReady={() => setReady(true)} theme={navigationTheme} linking={linking}>
        <View style={{ flex: 1 }}>
          <MainStack />
          <ToastHost />
        </View>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
