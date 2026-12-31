import React from "react";
import BackupCard from "@/components/BackupCard.jsx";
import {
  onMounted,
  ref,
  classList,
} from "@/hooks/vueCompat";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import { useCurrencyStore } from "@/stores/currencyStore";
import { HiOutlineShoppingBag } from "react-icons/hi2";
import toast from "react-hot-toast";
import ImageUploadField from "@/components/ImageUploadField.jsx";
import { resolveMediaUrl } from "@/utils/mediaUrl.js";
import { PRIVACY_DRAFT, RETURNS_DRAFT, TERMS_DRAFT } from "@/content/policyDrafts.js";

/** A page the owner writes. While the box is empty, our draft can be put in it; customers see it only after saving. */
function OwnerText({ title, draft, value, onChange }) {
  return (
    <div className="admin-card p-5 space-y-3">
      <h2 className="admin-section-title">{title}</h2>
      <p className="text-sm text-zinc-500">Customers read this in the shop and the app. While it is empty, they see no such page.</p>
      {value.trim() ? null : <button type="button" onClick={() => onChange(draft)} className="admin-btn-outline">Start with our draft</button>}
      <textarea aria-label={title} value={value} onChange={(event) => onChange(event.target.value)} rows={value ? 16 : 4} className="admin-input w-full" />
      {value === draft ? <p role="status" className="text-sm font-medium">This is our draft. Read it, change what you want, then save. A lawyer should look at it.</p> : null}
    </div>
  );
}

const emptyToNull = (v) => {
  const t = typeof v === "string" ? v.trim() : v;
  if (t === "" || t === undefined) return null;
  return t;
};

const GeneralSettingsPage = () => {
  const form = ref({
    storeName: "",
    tagline: "",
    description: "",
    email: "",
    phone: "",
    androidAppUrl: "",
    iosAppUrl: "",
    androidAppVersion: "",
    iosAppVersion: "",
    appMinimumVersion: "",
    address: "",
    language: "en",
    timezone: "UTC",
    currencyId: "",
    dateFormat: "DD MMM YYYY",
    weightUnit: "g",
    dimensionUnit: "cm",
    maintenanceMode: false,
    priceLockDays: 7,
    stockHoldDays: 3,
    adminIdleMinutes: 120,
    showOutOfStock: true,
    logoUrl: "",
    primaryColor: "#eaae36",
    secondaryColor: "#0a0a0a",
    welcomeMessage: "",
    deliveryTime: "",
    expressTime: "",
    shipsFrom: "",
    returnsPolicy: "",
    termsOfService: "",
    reviewAskDays: 3,
    googleReviewUrl: "",
    privacyPolicy: "",
    privacyPolicyVersion: 0,
    privacyPolicyUpdatedAt: null,
  });

  const currencyList = ref([]);
  const savedCurrencyId = ref("");
  const pageLoading = ref(true);
  const saving = ref(false);

  const applySettingsFromApi = (s) => {
    if (!s) return;
    form.value.storeName = s.store_name ?? "";
    form.value.tagline = s.tagline ?? "";
    form.value.description = s.description ?? "";
    form.value.email = s.email ?? "";
    form.value.phone = s.phone ?? "";
    form.value.androidAppUrl = s.android_app_url ?? "";
    form.value.iosAppUrl = s.ios_app_url ?? "";
    form.value.androidAppVersion = s.android_app_version ?? "";
    form.value.iosAppVersion = s.ios_app_version ?? "";
    form.value.appMinimumVersion = s.app_minimum_version ?? "";
    form.value.address = s.address ?? "";
    form.value.language = s.language ?? "en";
    form.value.timezone = s.timezone ?? "UTC";
    form.value.dateFormat = s.date_format ?? "DD MMM YYYY";
    form.value.weightUnit = s.weight_unit ?? "g";
    form.value.dimensionUnit = s.dimension_unit ?? "cm";
    form.value.maintenanceMode = Boolean(s.maintenance_mode);
    form.value.priceLockDays = s.price_lock_days ?? 7;
    form.value.stockHoldDays = s.stock_hold_days ?? 3;
    form.value.adminIdleMinutes = s.admin_idle_minutes ?? 120;
    form.value.showOutOfStock = s.show_out_of_stock !== false;
    form.value.logoUrl = s.logo_url ?? "";
    form.value.primaryColor = s.primary_color ?? "#eaae36";
    form.value.secondaryColor = s.secondary_color ?? "#0a0a0a";
    form.value.welcomeMessage = s.welcome_message ?? "";
    form.value.deliveryTime = s.delivery_time ?? "";
    form.value.expressTime = s.express_time ?? "";
    form.value.shipsFrom = s.ships_from ?? "";
    form.value.returnsPolicy = s.returns_policy ?? "";
    form.value.termsOfService = s.terms_of_service ?? "";
    form.value.reviewAskDays = s.review_ask_days ?? 3;
    form.value.googleReviewUrl = s.google_review_url ?? "";
    form.value.privacyPolicy = s.privacy_policy ?? "";
    form.value.privacyPolicyVersion = Number(s.privacy_policy_version ?? 0);
    form.value.privacyPolicyUpdatedAt = s.privacy_policy_updated_at ?? null;
  };

  const buildUpdatePayload = () => ({
    store_name: emptyToNull(form.value.storeName),
    tagline: emptyToNull(form.value.tagline),
    description: emptyToNull(form.value.description),
    email: emptyToNull(form.value.email),
    phone: emptyToNull(form.value.phone),
    android_app_url: emptyToNull(form.value.androidAppUrl),
    ios_app_url: emptyToNull(form.value.iosAppUrl),
    android_app_version: emptyToNull(form.value.androidAppVersion),
    ios_app_version: emptyToNull(form.value.iosAppVersion),
    app_minimum_version: emptyToNull(form.value.appMinimumVersion),
    address: emptyToNull(form.value.address),
    language: form.value.language || "en",
    timezone: form.value.timezone || "UTC",
    date_format: form.value.dateFormat || "DD MMM YYYY",
    weight_unit: form.value.weightUnit || "g",
    dimension_unit: form.value.dimensionUnit || "cm",
    maintenance_mode: Boolean(form.value.maintenanceMode),
    price_lock_days: Number(form.value.priceLockDays),
    stock_hold_days: Number(form.value.stockHoldDays),
    admin_idle_minutes: Number(form.value.adminIdleMinutes),
    show_out_of_stock: Boolean(form.value.showOutOfStock),
    logo_url: emptyToNull(form.value.logoUrl),
    primary_color: emptyToNull(form.value.primaryColor) ?? "#eaae36",
    secondary_color: emptyToNull(form.value.secondaryColor) ?? "#0a0a0a",
    welcome_message: emptyToNull(form.value.welcomeMessage),
    delivery_time: emptyToNull(form.value.deliveryTime),
    express_time: emptyToNull(form.value.expressTime),
    ships_from: emptyToNull(form.value.shipsFrom),
    returns_policy: emptyToNull(form.value.returnsPolicy),
    terms_of_service: emptyToNull(form.value.termsOfService),
    review_ask_days: Number(form.value.reviewAskDays),
    google_review_url: emptyToNull(form.value.googleReviewUrl),
    privacy_policy: emptyToNull(form.value.privacyPolicy),
  });

  onMounted(() => {
    void (async () => {
      pageLoading.value = true;
      try {
        await useCurrencyStore.getState().fetchCurrencies();
        const st = useCurrencyStore.getState();
        currencyList.value = st.list;
        const { data } = await api.get("/api/v1/admin/getStoreSettings");
        applySettingsFromApi(data.settings);

        const def = st.defaultCurrency ?? st.list.find((c) => c.is_default);
        if (def?.id) {
          savedCurrencyId.value = String(def.id);
          form.value.currencyId = savedCurrencyId.value;
        }
      } catch (err) {
        const msg = err?.response?.data?.error ?? err.message ?? "Could not load settings";
        toast.error(typeof msg === "string" ? msg : "Could not load settings");
      } finally {
        pageLoading.value = false;
      }
    })();
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    saving.value = true;
    try {
      await api.put("/api/v1/admin/updateStoreSettings", buildUpdatePayload());
      const currencyStore = useCurrencyStore.getState();
      if (form.value.currencyId && form.value.currencyId !== savedCurrencyId.value) {
        const currencyId = form.value.currencyId;
        await api.post("/api/v1/admin/setDefaultCurrency", {
          currency_id: Number(currencyId),
        });
        savedCurrencyId.value = currencyId;
        await currencyStore.fetchCurrencies();
        currencyStore.setSelectedCurrencyId(null);
      }
      const { data: fresh } = await api.get("/api/v1/admin/getStoreSettings");
      applySettingsFromApi(fresh.settings);
      toast.success("Settings saved");
    } catch (err) {
      const msg = err?.response?.data?.error ?? err?.response?.data?.message ?? err.message ?? "Save failed";
      toast.error(typeof msg === "string" ? msg : "Save failed");
    } finally {
      saving.value = false;
    }
  };

  const resetDefaults = async () => {
    const ok = await confirm({
      title: "Reset to defaults?",
      message: "Locale, formats, and related options will revert to their default values.",
      confirmLabel: "Reset",
      variant: "warning",
    });
    if (!ok) return;
    form.value.language = "en";
    form.value.timezone = "UTC";
    form.value.dateFormat = "DD MMM YYYY";
    form.value.weightUnit = "g";
    form.value.dimensionUnit = "cm";
    form.value.logoUrl = "";
    const usd = currencyList.value.find((c) => c.code === "USD");
    if (usd) {
      form.value.currencyId = String(usd.id);
    }
    toast.success("Defaults applied");
  };

  return (
    <div className={classList("max-w-3xl space-y-6")}>
      <div>
        <h1 className={classList("admin-page-title")}>General Settings</h1>
        <p className={classList("admin-page-subtitle")}>
          Configure your store&apos;s basic information and preferences
        </p>
      </div>
      {pageLoading.value ? (
        <div className={classList("flex justify-center py-24")}>
          <div
            className={classList(
              "admin-spinner"
            )}
          />
        </div>
      ) : null}
      <form
        onSubmit={(event) => void handleSubmit(event)}
        className={classList(pageLoading.value ? "hidden" : "space-y-6")}
      >
        <div
          className={classList(
            "admin-card p-5 space-y-4"
          )}
        >
          <h2
            className={classList(
              "admin-section-title"
            )}
          >
            Store Identity
          </h2>
          <div>
            <label className={classList("admin-label")}>
              Store Logo
            </label>
            <div className={classList("flex flex-col sm:flex-row gap-4")}>
              <div
                className={classList(
                  "w-16 h-16 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 flex items-center justify-center shrink-0 overflow-hidden"
                )}
              >
                {form.value.logoUrl ? (
                  <img src={resolveMediaUrl(form.value.logoUrl)} alt="" className="max-w-full max-h-full object-contain" />
                ) : (
                  <HiOutlineShoppingBag className="w-8 h-8 text-zinc-500 dark:text-zinc-400" aria-hidden />
                )}
              </div>
              <div className={classList("flex-1 min-w-0")}>
                <ImageUploadField
                  label="Store logo"
                  folder="store"
                  storeAs="url"
                  value={form.value.logoUrl ?? ""}
                  previewUrl={form.value.logoUrl ?? ""}
                  onChange={(url) => {
                    form.value.logoUrl = url;
                  }}
                  hint="Used in the admin header and storefront theme."
                />
              </div>
            </div>
          </div>
          <div className={classList("grid grid-cols-1 md:grid-cols-2 gap-4")}>
            <div className={classList("md:col-span-2")}>
              <label className={classList("admin-label")}>
                Store name <span className={classList("text-red-400")}>*</span>
              </label>
              <input
                value={form.value.storeName ?? ""}
                onChange={(event) => {
                  form.value.storeName = event.target.value;
                }}
                type="text"
                className={classList(
                  "admin-input w-full"
                )}
              />
            </div>
            <div className={classList("md:col-span-2")}>
              <label className={classList("admin-label")}>
                Store Tagline
              </label>
              <input
                value={form.value.tagline ?? ""}
                onChange={(event) => {
                  form.value.tagline = event.target.value;
                }}
                type="text"
                placeholder="e.g. Luxury Accessories for Every Occasion"
                className={classList(
                  "admin-input w-full"
                )}
              />
            </div>
            <div className={classList("md:col-span-2")}>
              <label className={classList("admin-label")}>
                Store Description
              </label>
              <textarea
                value={form.value.description ?? ""}
                onChange={(event) => {
                  form.value.description = event.target.value;
                }}
                rows={3}
                placeholder="Short description of your store..."
                className={classList(
                  "admin-input w-full resize-none"
                )}
              />
            </div>
          </div>
        </div>

        <div className={classList("admin-card p-6 space-y-4")}>
          <h2 className={classList("admin-section-title")}>
            Appearance &amp; Branding
          </h2>
          <p className={classList("text-xs text-neutral-500 -mt-1")}>
            Colors and welcome text apply to the web storefront and mobile app after save.
          </p>
          <div className={classList("grid grid-cols-1 md:grid-cols-2 gap-4")}>
            <div>
              <label className={classList("admin-label")}>
                Primary color (buttons, prices)
              </label>
              <div className={classList("flex items-center gap-3")}>
                <input
                  type="color"
                  value={form.value.primaryColor ?? "#eaae36"}
                  onChange={(e) => { form.value.primaryColor = e.target.value; }}
                  className={classList("h-10 w-14 rounded border border-neutral-300 dark:border-neutral-600 cursor-pointer")}
                />
                <input
                  type="text"
                  value={form.value.primaryColor ?? ""}
                  onChange={(e) => { form.value.primaryColor = e.target.value; }}
                  className={classList("admin-input flex-1 font-mono text-sm")}
                  placeholder="#eaae36"
                />
              </div>
            </div>
            <div>
              <label className={classList("admin-label")}>
                Secondary color (header, footer, nav)
              </label>
              <div className={classList("flex items-center gap-3")}>
                <input
                  type="color"
                  value={form.value.secondaryColor ?? "#0a0a0a"}
                  onChange={(e) => { form.value.secondaryColor = e.target.value; }}
                  className={classList("h-10 w-14 rounded border border-neutral-300 dark:border-neutral-600 cursor-pointer")}
                />
                <input
                  type="text"
                  value={form.value.secondaryColor ?? ""}
                  onChange={(e) => { form.value.secondaryColor = e.target.value; }}
                  className={classList("admin-input flex-1 font-mono text-sm")}
                  placeholder="#0a0a0a"
                />
              </div>
            </div>
            <div className={classList("md:col-span-2")}>
              <label className={classList("admin-label")}>
                Top bar welcome message
              </label>
              <input
                value={form.value.welcomeMessage ?? ""}
                onChange={(e) => { form.value.welcomeMessage = e.target.value; }}
                type="text"
                placeholder="Products from China, delivered worldwide"
                className={classList("admin-input")}
              />
            </div>
          </div>
          <div
            className={classList("rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700")}
            style={{
              background: `linear-gradient(180deg, ${form.value.secondaryColor ?? "#0a0a0a"} 0%, ${form.value.secondaryColor ?? "#0a0a0a"} 48px, #fff 48px)`,
            }}
          >
            <p className={classList("text-xs px-3 py-2 font-medium")} style={{ color: form.value.primaryColor ?? "#eaae36" }}>
              {form.value.welcomeMessage || "Welcome message preview"}
            </p>
            <div className={classList("px-4 py-3 flex items-center gap-2 bg-white dark:bg-neutral-900")}>
              <span className={classList("font-bold text-neutral-900 dark:text-white")}>{form.value.storeName || "Store"}</span>
              <span
                className={classList("ml-auto text-xs font-semibold text-white px-3 py-1.5 rounded")}
                style={{ background: form.value.primaryColor ?? "#eaae36" }}
              >
                Shop Now
              </span>
            </div>
          </div>
        </div>

        <div
          className={classList(
            "admin-card p-5 space-y-4"
          )}
        >
          <h2
            className={classList(
              "admin-section-title"
            )}
          >
            Contact Information
          </h2>
          <div className={classList("grid grid-cols-1 md:grid-cols-2 gap-4")}>
            <div>
              <label className={classList("admin-label")}>
                Support email <span className={classList("text-red-400")}>*</span>
              </label>
              <input
                value={form.value.email ?? ""}
                onChange={(event) => {
                  form.value.email = event.target.value;
                }}
                type="email"
                className={classList(
                  "admin-input w-full"
                )}
              />
            </div>
            <div>
              <label className={classList("admin-label")}>
                Support Phone
              </label>
              <input
                value={form.value.phone ?? ""}
                onChange={(event) => {
                  form.value.phone = event.target.value;
                }}
                type="tel"
                placeholder="+ country code and number"
                className={classList(
                  "admin-input w-full"
                )}
              />
            </div>
            <div className={classList("md:col-span-2")}>
              <label className={classList("admin-label")}>
                Business Address
              </label>
              <input
                value={form.value.address ?? ""}
                onChange={(event) => {
                  form.value.address = event.target.value;
                }}
                type="text"
                placeholder="Street address, city, country"
                className={classList(
                  "admin-input w-full"
                )}
              />
            </div>
            <div>
              <label htmlFor="android-app-url" className={classList("admin-label")}>
                Google Play link
              </label>
              <input
                id="android-app-url"
                value={form.value.androidAppUrl ?? ""}
                onChange={(event) => {
                  form.value.androidAppUrl = event.target.value;
                }}
                type="url"
                placeholder="https://"
                className={classList("admin-input w-full")}
              />
            </div>
            <div>
              <label htmlFor="ios-app-url" className={classList("admin-label")}>
                App Store link
              </label>
              <input
                id="ios-app-url"
                value={form.value.iosAppUrl ?? ""}
                onChange={(event) => {
                  form.value.iosAppUrl = event.target.value;
                }}
                type="url"
                placeholder="https://"
                className={classList("admin-input w-full")}
              />
            </div>
            <div>
              <label htmlFor="android-app-version" className={classList("admin-label")}>
                Version in Google Play
              </label>
              <input
                id="android-app-version"
                value={form.value.androidAppVersion ?? ""}
                onChange={(event) => {
                  form.value.androidAppVersion = event.target.value;
                }}
                type="text"
                inputMode="decimal"
                pattern="\d+\.\d+\.\d+"
                placeholder="1.1.0"
                className={classList("admin-input w-full")}
              />
              <p className={classList("text-xs text-zinc-500 mt-1")}>Fill this after Google approves an update, for example 1.1.0. Older apps then show "A new version is ready".</p>
            </div>
            <div>
              <label htmlFor="ios-app-version" className={classList("admin-label")}>
                Version in the App Store
              </label>
              <input
                id="ios-app-version"
                value={form.value.iosAppVersion ?? ""}
                onChange={(event) => {
                  form.value.iosAppVersion = event.target.value;
                }}
                type="text"
                inputMode="decimal"
                pattern="\d+\.\d+\.\d+"
                placeholder="1.1.0"
                className={classList("admin-input w-full")}
              />
              <p className={classList("text-xs text-zinc-500 mt-1")}>Fill this after Apple approves an update.</p>
            </div>
            <div>
              <label htmlFor="app-minimum-version" className={classList("admin-label")}>
                Oldest version that still works
              </label>
              <input
                id="app-minimum-version"
                value={form.value.appMinimumVersion ?? ""}
                onChange={(event) => {
                  form.value.appMinimumVersion = event.target.value;
                }}
                type="text"
                inputMode="decimal"
                pattern="\d+\.\d+\.\d+"
                placeholder="1.1.0"
                className={classList("admin-input w-full")}
              />
              <p className={classList("text-xs text-zinc-500 mt-1")}>Leave empty normally. Apps older than this must update before they can continue.</p>
            </div>
          </div>
        </div>

        <div
          className={classList(
            "admin-card p-5 space-y-4"
          )}
        >
          <h2
            className={classList(
              "admin-section-title"
            )}
          >
            Locale & Format
          </h2>
          <div className={classList("grid grid-cols-1 md:grid-cols-2 gap-4")}>
            <div>
              <label className={classList("admin-label")}>
                Default Language
              </label>
              <select
                value={form.value.language ?? ""}
                onChange={(event) => {
                  form.value.language = event.target.value;
                }}
                className={classList(
                  "admin-input w-full"
                )}
              >
                <option value="en">English</option>
                <option value="fr">French</option>
                <option value="ar">Arabic</option>
                <option value="sw">Swahili</option>
                <option value="zh">Chinese</option>
              </select>
            </div>
            <div>
              <label className={classList("admin-label")}>
                Timezone
              </label>
              <select
                value={form.value.timezone ?? ""}
                onChange={(event) => {
                  form.value.timezone = event.target.value;
                }}
                className={classList(
                  "admin-input w-full"
                )}
              >
                <option value="UTC">UTC</option>
                <option value="Asia/Shanghai">Asia/Shanghai (CST)</option>
                <option value="Africa/Dar_es_Salaam">Africa/Dar es Salaam (EAT)</option>
                <option value="America/New_York">America/New York (EST)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
                <option value="Europe/Paris">Europe/Paris (CET)</option>
                <option value="Asia/Dubai">Asia/Dubai (GST)</option>
              </select>
            </div>
            <div>
              <label className={classList("admin-label")}>
                Default Currency
              </label>
              <select
                value={form.value.currencyId ?? ""}
                onChange={(event) => { form.value.currencyId = event.target.value; }}
                className={classList(
                  "admin-input w-full"
                )}
              >
                <option value="">Select currency</option>
                {(currencyList.value || []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name} ({c.symbol})
                  </option>
                ))}
              </select>
              <p className={classList("text-xs text-zinc-500 mt-1")}>
                Used when a shopper has no currency preference.
              </p>
            </div>
            <div>
              <label className={classList("admin-label")}>
                Date Format
              </label>
              <select
                value={form.value.dateFormat ?? ""}
                onChange={(event) => {
                  form.value.dateFormat = event.target.value;
                }}
                className={classList(
                  "admin-input w-full"
                )}
              >
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                <option value="DD MMM YYYY">DD MMM YYYY</option>
              </select>
            </div>
            <div>
              <label className={classList("admin-label")}>
                Weight Unit
              </label>
              <select
                value={form.value.weightUnit ?? ""}
                onChange={(event) => {
                  form.value.weightUnit = event.target.value;
                }}
                className={classList(
                  "admin-input w-full"
                )}
              >
                <option value="kg">Kilograms (kg)</option>
                <option value="g">Grams (g)</option>
                <option value="lb">Pounds (lb)</option>
                <option value="oz">Ounces (oz)</option>
              </select>
            </div>
            <div>
              <label className={classList("admin-label")}>
                Dimension Unit
              </label>
              <select
                value={form.value.dimensionUnit ?? ""}
                onChange={(event) => {
                  form.value.dimensionUnit = event.target.value;
                }}
                className={classList(
                  "admin-input w-full"
                )}
              >
                <option value="cm">Centimeters (cm)</option>
                <option value="mm">Millimeters (mm)</option>
                <option value="in">Inches (in)</option>
              </select>
            </div>
          </div>
        </div>

        <div className={classList("admin-card p-5 space-y-4")}>
          <h2 className={classList("admin-section-title")}>Delivery time</h2>
          <p className={classList("text-xs text-zinc-500 -mt-1")}>
            Customers read “About …” with this text on the product, at checkout and in Help. While it is empty, they see nothing.
          </p>
          <input
            type="text"
            aria-label="Delivery time"
            maxLength={120}
            value={form.value.deliveryTime ?? ""}
            onChange={(event) => {
              form.value.deliveryTime = event.target.value;
            }}
            placeholder="30 to 35 days after payment, depending on your country"
            className={classList("admin-input w-full")}
          />
          <div>
            <label htmlFor="express-time" className="admin-label">Express delivery time</label>
            <input id="express-time" type="text" maxLength={120} value={form.value.expressTime ?? ""} onChange={(event) => { form.value.expressTime = event.target.value; }} placeholder="7 days" className="admin-input w-full" />
            <p className="mt-1 text-sm text-zinc-500">Customers can then choose normal or express at checkout. Leave it empty if you do not offer express.</p>
          </div>
          <div>
            <label htmlFor="ships-from" className="admin-label">Orders leave from</label>
            <input id="ships-from" type="text" maxLength={120} value={form.value.shipsFrom ?? ""} onChange={(event) => { form.value.shipsFrom = event.target.value; }} placeholder="Guangzhou, China" className="admin-input w-full" />
            <p className="mt-1 text-sm text-zinc-500">The start of the route that customers see on their order.</p>
          </div>
        </div>

        <OwnerText title="Returns and refunds" draft={RETURNS_DRAFT} value={form.value.returnsPolicy ?? ""} onChange={(text) => { form.value.returnsPolicy = text; }} />
        <OwnerText title="Terms of service" draft={TERMS_DRAFT} value={form.value.termsOfService ?? ""} onChange={(text) => { form.value.termsOfService = text; }} />

        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">Customer reviews</h2>
          <div>
            <label htmlFor="review-days" className="admin-label">Ask for a review, days after an order is delivered</label>
            <input id="review-days" type="number" min={0} max={60} required value={form.value.reviewAskDays ?? 3} onChange={(event) => { form.value.reviewAskDays = event.target.value; }} className="admin-input w-28" />
            <p className="mt-1 text-sm text-zinc-500">Every customer is asked once for each order, by email and in their notifications. Not while a problem is reported. With an own agent we wait 30 days more. Write 0 to ask nobody.</p>
          </div>
          <div>
            <label htmlFor="google-review" className="admin-label">Link to your Google reviews</label>
            <input id="google-review" type="url" maxLength={500} value={form.value.googleReviewUrl ?? ""} onChange={(event) => { form.value.googleReviewUrl = event.target.value; }} placeholder="https://g.page/r/…/review" className="admin-input w-full" />
            <p className="mt-1 text-sm text-zinc-500">From your Google Business Profile, under “Ask for reviews”. While it is empty, customers only review the products in the shop.</p>
          </div>
        </div>

        <div
          className={classList(
            "admin-card p-5 space-y-4"
          )}
        >
          <h2
            className={classList(
              "admin-section-title"
            )}
          >
            Privacy Policy
          </h2>
          <p className={classList("text-xs text-zinc-500 -mt-1")}>
            Shown on the web shop and mobile app. Customers must accept it to create an account or place an order.
            Saving a changed policy publishes a new version — every customer is asked to re-accept before their next
            order.
          </p>
          {form.value.privacyPolicy === PRIVACY_DRAFT
            ? <p role="status" className="text-sm font-medium">This is our draft. Read it, change what you want, then save. A lawyer should look at it.</p>
            : <button type="button" onClick={() => { form.value.privacyPolicy = PRIVACY_DRAFT; }} className="admin-btn-outline">Replace with our draft</button>}
          <textarea
            aria-label="Privacy policy"
            value={form.value.privacyPolicy ?? ""}
            onChange={(event) => {
              form.value.privacyPolicy = event.target.value;
            }}
            rows={12}
            placeholder="Write your privacy policy here…"
            className={classList(
              "admin-input w-full resize-y font-mono"
            )}
          />
          <p className={classList("text-xs text-zinc-500")}>
            {form.value.privacyPolicyVersion > 0
              ? `Current version: v${form.value.privacyPolicyVersion}${
                  form.value.privacyPolicyUpdatedAt
                    ? ` — published ${new Date(form.value.privacyPolicyUpdatedAt).toLocaleString()}`
                    : ""
                }`
              : "No privacy policy published yet — acceptance is not enforced until you publish one."}
          </p>
        </div>

        <div
          className={classList(
            "admin-card p-5 space-y-4"
          )}
        >
          <h2
            className={classList(
              "admin-section-title"
            )}
          >
            Store Status
          </h2>
          <div className={classList("space-y-3")}>
            <label
              className={classList(
                "flex items-center justify-between cursor-pointer p-3 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800/50 transition-colors"
              )}
            >
              <div>
                <p className={classList("text-sm font-medium text-zinc-800 dark:text-zinc-200")}>Pause new orders</p>
                <p className={classList("text-xs text-zinc-500")}>Customers can look around, open their orders, pay for them and write to you, but not place a new order</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={form.value.maintenanceMode}
                aria-label="Pause new orders"
                onClick={() => {
                  form.value.maintenanceMode = !form.value.maintenanceMode;
                }}
                className={classList(
                  "relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200",
                  form.value.maintenanceMode ? "bg-red-500" : "bg-zinc-200 dark:bg-zinc-700"
                )}
              >
                <span
                  className={classList(
                    "inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200",
                    form.value.maintenanceMode ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </label>
            <label
              className={classList(
                "flex items-center justify-between cursor-pointer p-3 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800/50 transition-colors"
              )}
            >
              <div>
                <p className={classList("text-sm font-medium text-zinc-800 dark:text-zinc-200")}>
                  Show Out of Stock Products
                </p>
                <p className={classList("text-xs text-zinc-500")}>
                  When this is off, products without enough pieces for one order are hidden from the shop and the app
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={form.value.showOutOfStock}
                aria-label="Show out of stock products"
                onClick={() => {
                  form.value.showOutOfStock = !form.value.showOutOfStock;
                }}
                className={classList(
                  "relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200",
                  form.value.showOutOfStock ? "bg-brand" : "bg-zinc-200 dark:bg-zinc-700"
                )}
              >
                <span
                  className={classList(
                    "inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200",
                    form.value.showOutOfStock ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </label>
            <div className={classList("flex items-center justify-between gap-4 p-3")}>
              <div>
                <label htmlFor="price-lock-days" className={classList("text-sm font-medium text-zinc-800 dark:text-zinc-200")}>Keep cart prices for (days)</label>
                <p className={classList("text-xs text-zinc-500")}>Shilling prices in a cart do not move with the daily exchange rate for this long. 0 switches it off.</p>
              </div>
              <input
                id="price-lock-days"
                type="number"
                min={0}
                max={90}
                required
                value={form.value.priceLockDays}
                onChange={(event) => {
                  form.value.priceLockDays = event.target.value;
                }}
                className={classList(
                  "admin-input w-24 shrink-0"
                )}
              />
            </div>
            <div className={classList("flex items-center justify-between gap-4 p-3")}>
              <div>
                <label htmlFor="stock-hold-days" className={classList("text-sm font-medium text-zinc-800 dark:text-zinc-200")}>Keep products for unpaid orders (days)</label>
                <p className={classList("text-xs text-zinc-500")}>Nobody else can order these pieces in that time. After it, or with 0, others can.</p>
              </div>
              <input
                id="stock-hold-days"
                type="number"
                min={0}
                max={30}
                required
                value={form.value.stockHoldDays}
                onChange={(event) => {
                  form.value.stockHoldDays = event.target.value;
                }}
                className={classList("admin-input w-24 shrink-0")}
              />
            </div>
            <div className={classList("flex items-center justify-between gap-4 p-3")}>
              <div>
                <label htmlFor="admin-idle-minutes" className={classList("text-sm font-medium text-zinc-800 dark:text-zinc-200")}>Sign out of the admin after (minutes)</label>
                <p className={classList("text-xs text-zinc-500")}>Only counts time when nobody is using the admin.</p>
              </div>
              <input
                id="admin-idle-minutes"
                type="number"
                min={10}
                max={1440}
                required
                value={form.value.adminIdleMinutes}
                onChange={(event) => {
                  form.value.adminIdleMinutes = event.target.value;
                }}
                className={classList(
                  "admin-input w-24 shrink-0"
                )}
              />
            </div>
          </div>
        </div>

        <div className={classList("flex items-center gap-3 justify-end")}>
          <button
            type="button"
            onClick={() => {
              void resetDefaults();
            }}
            className={classList(
              "admin-btn-outline"
            )}
          >
            {" "}
            Reset Defaults{" "}
          </button>
          <button
            type="submit"
            disabled={saving.value}
            className={classList(
              "admin-btn-primary"
            )}
          >
            {saving.value ? "Saving…" : "Save Settings"}
          </button>
        </div>
      </form>
      <BackupCard />
    </div>
  );
};

export default GeneralSettingsPage;
