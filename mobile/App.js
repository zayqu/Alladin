import React from "react";
import { useFonts } from "expo-font";
import { DMSans_400Regular } from "@expo-google-fonts/dm-sans/400Regular";
import { DMSans_500Medium } from "@expo-google-fonts/dm-sans/500Medium";
import { DMSans_600SemiBold } from "@expo-google-fonts/dm-sans/600SemiBold";
import { DMSans_700Bold } from "@expo-google-fonts/dm-sans/700Bold";
import AppErrorBoundary from "./src/components/AppErrorBoundary";
import RootNavigator from "./src/navigation/RootNavigator";
import { useLanguage } from "./src/i18n/language";

export default function App() {
  const [loaded, failed] = useFonts({ DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold });
  const { code, load } = useLanguage();
  React.useEffect(() => { void load(); }, [load]);
  if (!code || (!loaded && !failed)) return null;
  return (
    <AppErrorBoundary key={code}>
      <RootNavigator />
    </AppErrorBoundary>
  );
}
