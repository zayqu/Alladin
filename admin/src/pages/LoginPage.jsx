import React from "react";
import { computed, onBeforeUnmount, onMounted, reactive, ref, useRoute, useRouter, watch, classList } from "@/hooks/vueCompat";
import { useUserStore } from "@/stores/userStore";
import {
  EyeIcon,
  EyeSlashIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/outline";
const LoginPage = () => {
  const router = useRouter();
  const signIn = useUserStore((s) => s.signIn);

  // Form state
  const form = reactive({
    email: "",
    password: "",
  });

  // UI state
  const isLoading = ref(false);
  const errorMessage = ref("");
  const showPassword = ref(false);

  // Toggle password visibility
  const togglePasswordVisibility = () => {
    showPassword.value = !showPassword.value;
  };

  // Email validation
  const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Handle login
  const handleLogin = async (event) => {
    event.preventDefault();
    errorMessage.value = "";
    if (!form.email.trim() || !form.password.trim()) {
      errorMessage.value = "Please enter both email and password";
      return;
    }

    if (!isValidEmail(form.email.trim())) {
      errorMessage.value = "Please enter a valid email address";
      return;
    }

    const email = form.email.trim().toLowerCase();
    const password = form.password.trim();

    isLoading.value = true;
    try {
      await signIn({ email, password });
      // After being signed out in the middle of work, go back to the same page.
      const returnTo = sessionStorage.getItem("alladin-admin-return-to");
      sessionStorage.removeItem("alladin-admin-return-to");
      router.push(returnTo && returnTo !== "/" ? returnTo : "/dashboard");
    } catch (err) {
      const msg =
        err?.response?.data?.error ?? err?.response?.data?.message ?? err.message ?? "Sign in failed";
      errorMessage.value = typeof msg === "string" ? msg : "Sign in failed";
    } finally {
      isLoading.value = false;
    }
  };
  return (
    <div className={classList("flex flex-col justify-center py-12 sm:px-6 lg:px-8")}><div className={classList("sm:mx-auto sm:w-full sm:max-w-md")}><div className={classList("flex justify-center")}><div className={classList("h-20 w-20 sm:h-24 sm:w-24")}><img src="/icon01.png" alt="Alladin" className={classList("h-full w-full object-contain")} /></div></div><h2 className={classList("mt-6 text-center text-3xl font-bold tracking-tight text-gray-900 dark:text-white")}> Welcome Back </h2><p className={classList("mt-2 text-center text-sm text-gray-600 dark:text-gray-400")}> Sign in to your dashboard </p></div><div className={classList("mt-8 sm:mx-auto sm:w-full sm:max-w-md")}><div className={classList("bg-white dark:bg-gray-800 py-8 px-4 shadow-lg rounded-lg sm:px-10")}>{errorMessage.value ? (<div className={classList("mb-6 p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800")}><div className={classList("flex items-center")}><ExclamationTriangleIcon className={classList("h-5 w-5 text-red-600 dark:text-red-400 mr-3")}></ExclamationTriangleIcon><p className={classList("text-red-800 dark:text-red-300 text-sm")}>{errorMessage.value}</p></div></div>) : (null)}<form onSubmit={(event) => void handleLogin(event)} className={classList("space-y-6")}><div><label htmlFor="email" className={classList("block text-sm font-medium text-gray-700 dark:text-gray-300")}> Email Address </label><div className={classList("mt-1")}><input value={form.email ?? ""} onChange={(event) => { form.email = event.target.value; }} id="email" name="email" type="email" required={true} autoComplete="email" placeholder="Enter your email" className={classList("block w-full px-3 py-2 border rounded-lg shadow-sm focus:outline-none focus:border-brand transition-colors bg-white border-gray-300 text-gray-900 placeholder-gray-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400")} /></div></div><div><label htmlFor="password" className={classList("block text-sm font-medium text-gray-700 dark:text-gray-300")}> Password </label><div className={classList("mt-1 relative")}><input value={form.password ?? ""} onChange={(event) => { form.password = event.target.value; }} id="password" name="password" type={showPassword.value ? 'text' : 'password'} required={true} autoComplete="current-password" placeholder="Enter your password" className={classList("block w-full px-3 py-2 border rounded-lg shadow-sm focus:outline-none focus:border-brand transition-colors bg-white border-gray-300 text-gray-900 placeholder-gray-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400 pr-10")} /><button type="button" onClick={(event) => { togglePasswordVisibility(event); }} className={classList("absolute inset-y-0 right-0 pr-3 flex items-center")}>{showPassword.value ? (<EyeIcon className={classList("h-5 w-5 text-gray-400")}></EyeIcon>) : (<EyeSlashIcon className={classList("h-5 w-5 text-gray-400")}></EyeSlashIcon>)}</button></div></div><div className={classList("flex items-center justify-between")}><div className={classList("flex items-center")}><input checked={form.rememberMe} onChange={(event) => { form.rememberMe = event.target.checked; }} id="remember-me" name="remember-me" type="checkbox" className={classList("h-4 w-4 text-brand focus:ring-brand border-gray-300 rounded")} /><label htmlFor="remember-me" className={classList("ml-2 block text-sm text-gray-700 dark:text-gray-300")}> Remember me </label></div><div className={classList("text-sm")}><a href="#" className={classList("font-medium text-brand hover:text-brand")}> Forgot your password? </a></div></div><div><button type="submit" disabled={isLoading.value} className={classList("w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white admin-btn-primary focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed transition-colors")}>{isLoading.value ? (<span><ArrowPathIcon className={classList("h-5 w-5 animate-spin mr-2 inline")}></ArrowPathIcon></span>) : (<span> Sign in </span>)}</button></div></form><div className={classList("mt-8 pt-6 border-t border-gray-200 dark:border-gray-700")}><p className={classList("text-xs text-center text-gray-500 dark:text-gray-400")}> © {new Date().getFullYear()} Admin Dashboard. All rights reserved. </p></div></div></div></div>
  );
};
export default LoginPage;