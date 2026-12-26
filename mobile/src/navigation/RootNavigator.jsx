import React from "react";
import {
  NavigationContainer,
  DarkTheme,
  DefaultTheme,
  useNavigation,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Platform, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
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
import BannerPopup from "../components/shop/BannerPopup";
import PrivacyPolicyGate from "../components/shop/PrivacyPolicyGate";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function tabIcon(name, focused, color, size) {
  return <Ionicons name={focused ? name : `${name}-outline`} size={size} color={color} />;
}

function cartTabBadge(itemCount) {
  if (itemCount <= 0) return undefined;
  if (itemCount > 99) return "99+";
  return itemCount;
}

const TAB_BAR_BODY_HEIGHT = 56;

function MainTabs() {
  const itemCount = useCartStore(selectCartItemCount);
  const { colors } = useAppTheme();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === "android" ? 10 : 0);
  const tabBarHeight = TAB_BAR_BODY_HEIGHT + bottomInset;

  return (
    <>
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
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
          title: "Home",
          tabBarIcon: ({ focused, color, size }) => tabIcon("home", focused, color, size),
        }}
      />
      <Tab.Screen
        name="ShopTab"
        component={ProductListScreen}
        initialParams={{ title: "Shop", tabMode: true }}
        options={{
          title: "Shop",
          tabBarIcon: ({ focused, color, size }) => tabIcon("bag", focused, color, size),
        }}
      />
      <Tab.Screen
        name="CategoriesTab"
        component={CategoriesScreen}
        options={{
          title: "Categories",
          tabBarIcon: ({ focused, color, size }) => tabIcon("grid", focused, color, size),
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
          tabBarIcon: ({ focused, color, size }) => tabIcon("cart", focused, color, size),
        }}
      />
      <Tab.Screen
        name="AccountTab"
        component={AccountScreen}
        options={{
          title: "Account",
          tabBarIcon: ({ focused, color, size }) => tabIcon("person", focused, color, size),
        }}
      />
    </Tab.Navigator>
    <BannerPopup colors={colors} navigation={navigation} />
    <PrivacyPolicyGate colors={colors} navigation={navigation} />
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
      <NavigationContainer theme={navigationTheme} linking={linking}>
        <View style={{ flex: 1 }}>
          <MainStack />
          <ToastHost />
        </View>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
