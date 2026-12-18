import { Route, Routes } from "react-router";
import { ActivityScreen } from "./screens/ActivityScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { PlanScreen } from "./screens/PlanScreen";
import { WalletsScreen } from "./screens/WalletsScreen";
import { AppShell } from "./shell/AppShell";

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomeScreen />} />
        <Route path="activity" element={<ActivityScreen />} />
        <Route path="plan" element={<PlanScreen />} />
        <Route path="wallets" element={<WalletsScreen />} />
      </Route>
    </Routes>
  );
}
