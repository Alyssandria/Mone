import { Route, Routes } from "react-router";
import { AppLayout } from "./components/AppLayout";
import { ActivityScreen } from "./screens/ActivityScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { PlanScreen } from "./screens/PlanScreen";
import { WalletsScreen } from "./screens/WalletsScreen";

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomeScreen />} />
        <Route path="activity" element={<ActivityScreen />} />
        <Route path="plan" element={<PlanScreen />} />
        <Route path="wallets" element={<WalletsScreen />} />
      </Route>
    </Routes>
  );
}
