import { lazy, Suspense } from "react";
import { BrowserRouter, useLocation } from "react-router-dom";
import { isOverlayPath } from "../utils/paths.js";

const OverlayRoutes = lazy(() => import("./OverlayRoutes.jsx"));
const WebRoutes = lazy(() => import("./WebRoutes.jsx"));

function Screens() {
  const { pathname } = useLocation();
  return isOverlayPath(pathname) ? <OverlayRoutes /> : <WebRoutes />;
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={null}>
        <Screens />
      </Suspense>
    </BrowserRouter>
  );
}
