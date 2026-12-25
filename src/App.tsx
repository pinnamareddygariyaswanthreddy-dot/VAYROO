import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ScrollManager } from "@/components/layout/ScrollManager";
import { ErrorBoundary } from "@/components/layout/ErrorBoundary";

const Home = lazy(() => import("./pages/Home"));
const StudioPage = lazy(() => import("./pages/StudioPage"));
const FleetPage = lazy(() => import("./pages/FleetPage"));
const VehicleDetailPage = lazy(() => import("./pages/VehicleDetailPage"));
const GaragePage = lazy(() => import("./pages/GaragePage"));
const NotFound = lazy(() => import("./pages/NotFound"));

export default function App() {
  return (
    <div className="flex min-h-screen flex-col bg-[#08090d] text-white">
      <ScrollManager />
      <SiteHeader />
      <div className="flex-1">
        <ErrorBoundary>
          <Suspense fallback={<div className="mx-auto max-w-[1440px] px-8 py-24 text-sm uppercase tracking-[0.2em] text-white/50">Loading VAYRO view…</div>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/studio" element={<StudioPage />} />
              <Route path="/fleet" element={<FleetPage />} />
              <Route path="/fleet/:slug" element={<VehicleDetailPage />} />
              <Route path="/garage" element={<GaragePage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </div>
      <SiteFooter />
    </div>
  );
}
