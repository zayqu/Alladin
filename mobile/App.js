import AppErrorBoundary from "./src/components/AppErrorBoundary";
import RootNavigator from "./src/navigation/RootNavigator";

export default function App() {
  return (
    <AppErrorBoundary>
      <RootNavigator />
    </AppErrorBoundary>
  );
}
