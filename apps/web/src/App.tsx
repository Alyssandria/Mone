import { Route, Routes } from "react-router";
import { AppLayout } from "./components/AppLayout";
import { ActivityScreen } from "./screens/ActivityScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { PlanScreen } from "./screens/PlanScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { SignInScreen } from "./screens/SignInScreen";
import { WalletsScreen } from "./screens/WalletsScreen";
import { errorMessage, useSession } from "./session";
import { Button, Notice } from "./ui/form";

export function App() {
  const session = useSession();

  if (session.isPending) return null;
  if (session.data === undefined) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-4 px-5">
        <Notice tone="crit">{errorMessage(session.error)}</Notice>
        <Button onClick={() => session.refetch()}>Try again</Button>
      </main>
    );
  }
  // The address is kept, so signing in returns to the screen that was asked for.
  if (session.data === null) return <SignInScreen />;

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomeScreen />} />
        <Route path="activity" element={<ActivityScreen />} />
        <Route path="plan" element={<PlanScreen />} />
        <Route path="wallets" element={<WalletsScreen />} />
        <Route path="settings" element={<SettingsScreen />} />
      </Route>
    </Routes>
  );
}
