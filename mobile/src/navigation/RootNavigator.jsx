import React from "react";
import {
  NavigationContainer,
  DarkTheme,
  DefaultTheme,
  useNavigation,
  useNavigationContainerRef,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Image, Platform, StyleSheet, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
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
import { useCartStore, selectCartItemCount } from "../stores/cartStore";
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
import ShopTopBar from "../components/shop/ShopTopBar";
import UpdateNotice from "../components/shop/UpdateNotice";
import { useAppUpdate } from "../hooks/useAppUpdate";
import PrivacyPolicyGate from "../components/shop/PrivacyPolicyGate";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const TAB_ICONS = {
  shop: require("../../assets/tabs/shop.png"),
  categories: require("../../assets/tabs/categories.png"),
  cart: require("../../assets/tabs/cart.png"),
  orders: require("../../assets/tabs/orders.png"),
  account: require("../../assets/tabs/account.png"),
};

function tabIcon(name, color) {
  return <Image source={TAB_ICONS[name]} style={{ width: 24, height: 24, tintColor: color }} accessibilityIgnoresInvertColors />;
}

function cartTabBadge(itemCount) {
  if (itemCount <= 0) return undefined;
  if (itemCount > 99) return "99+";
  return itemCount;
}

const TAB_BAR_BODY_HEIGHT = 56;

function MainTabs() {
  const itemCount = useCartStore(selectCartItemCount);
  const { update, postpone } = useAppUpdate();
  const { colors } = useAppTheme();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === "android" ? 10 : 0);
  const tabBarHeight = TAB_BAR_BODY_HEIGHT + bottomInset;

  return (
    <>
    <Tab.Navigator
      screenOptions={{
        // The search finds products, not orders: it is not on the Orders and Account tabs.
        header: ({ navigation: nav, route }) => <ShopTopBar navigation={nav} search={!["OrdersTab", "AccountTab"].includes(route.name)} />,
        tabBarStyle: {
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.border,
          backgroundColor: colors.tabBarBg,
          paddingTop: 6,
          paddingBottom: bottomInset,
          height: tabBarHeight + 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontFamily: fontFor(500),
          marginBottom: 0,
        },
        tabBarInactiveTintColor: colors.muted,
        tabBarActiveTintColor: colors.text,
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{
          title: "Shop",
          tabBarIcon: ({ color }) => tabIcon("shop", color),
        }}
      />
      <Tab.Screen
        name="ShopTab"
        component={ProductListScreen}
        initialParams={{ title: "All products", tabMode: true }}
        options={{
          // The full product list: opened from the Shop page, not from the menu.
          title: "All products",
          tabBarButton: () => null,
          tabBarItemStyle: { display: "none" },
        }}
      />
      <Tab.Screen
        name="CategoriesTab"
        component={CategoriesScreen}
        options={{
          title: "Categories",
          tabBarIcon: ({ color }) => tabIcon("categories", color),
        }}
      />
      <Tab.Screen
        name="CartTab"
        component={CartScreen}
        options={{
          title: "Cart",
          tabBarBadge: cartTabBadge(itemCount),
          tabBarBadgeStyle: {
            backgroundColor: colors.accent,
            color: colors.btnOnPrimary,
            fontSize: 10,
            fontWeight: "700",
          },
          tabBarIcon: ({ color }) => tabIcon("cart", color),
        }}
      />
      <Tab.Screen
        name="OrdersTab"
        component={OrdersScreen}
        initialParams={{ tabMode: true }}
        options={{
          title: "Orders",
          tabBarIcon: ({ color }) => tabIcon("orders", color),
        }}
      />
      <Tab.Screen
        name="AccountTab"
        component={AccountScreen}
        options={{
          title: "Account",
          tabBarIcon: ({ color }) => tabIcon("account", color),
        }}
      />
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

function MainStack() {
  const { colors } = useAppTheme();

  return (
    <Stack.Navigator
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
