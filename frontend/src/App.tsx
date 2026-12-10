import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router";
import { NavBar } from "./components/navBar";
import { HomePage } from "./screens/Home";
import { ScanPage } from "./screens/scanner/ScannerScreen";
import { PantreePage } from "./screens/Pantree";
import type { Page } from "./components/navBar";

const pagePaths: Record<Page, string> = {
  Home: "/",
  Pantree: "/pantree",
  Scan: "/scan",
  Recipes: "/recipes",
  Shopping: "/shopping",
};

function AppLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const currentPath = pathname.replace(/\/+$/, "") || "/";
  const selectedPage =
    (Object.keys(pagePaths) as Page[]).find((page) => pagePaths[page] === currentPath) ?? "Home";

  return (
    <div className="flex flex-col h-dvh grow-0">
      <div className="flex-1 overflow-auto pt-safe-top pb-16">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/pantree" element={<PantreePage />} />
          <Route path="/scan" element={<ScanPage />} />
          <Route path="/recipes" element={<div />} />
          <Route path="/shopping" element={<div />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <NavBar fixed selectedPage={selectedPage} onNavigate={(page) => navigate(pagePaths[page])} />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}

export default App;
