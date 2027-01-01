import { Route, Routes } from "react-router-dom";
import OverlayPage from "../pages/OverlayPage/OverlayPage.jsx";

export default function OverlayRoutes() {
  return (
    <Routes>
      <Route path="/obs/:challengeId" element={<OverlayPage />} />
      <Route path="/overlay/:challengeId" element={<OverlayPage />} />
    </Routes>
  );
}
