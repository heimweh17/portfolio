import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Navigate, Outlet, RouterProvider, ScrollRestoration } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { MapThemeProvider } from "./components/MapThemeProvider";
import HomePage from "./pages/HomePage";
import AtlasPage from "./pages/AtlasPage";
import StatusPage from "./pages/StatusPage";
import LabPage from "./pages/LabPage";
import NowPage from "./pages/NowPage";
import GuestbookPage from "./pages/GuestbookPage";
import { BeyondWorkPage, ExperienceDetailPage, NotFound, ProjectPage, ResumePage } from "./pages/DetailPages";

const collectAnalytics = import.meta.env.PROD && ["aliu.me", "www.aliu.me"].includes(window.location.hostname);

if (collectAnalytics) {
  Object.assign(window, { sc_project: 13371545, sc_invisible: 1, sc_security: "f5ae3061" });
  const statcounter = document.createElement("script");
  statcounter.src = "https://www.statcounter.com/counter/counter.js";
  statcounter.async = true;
  document.body.append(statcounter);
}

const router = createBrowserRouter([
  {
    element: (
      <MapThemeProvider>
        <Outlet />
      </MapThemeProvider>
    ),
    children: ["/", "/zh"].map((base) => ({
      path: base,
      lazy: async () => ({ Component: (await import("./App")).default }),
      children: [
        { index: true, element: <HomePage /> },
        { path: "projects", element: <Navigate replace to={base + "#projects"} /> },
        { path: "projects/:slug", element: <ProjectPage /> },
        { path: "experience", element: <Navigate replace to={base + "#experience"} /> },
        {
          path: "experience/uf-sase",
          element: <Navigate replace to={base === "/" ? "/beyond-work#uf-sase" : "/zh/beyond-work#uf-sase"} />,
        },
        { path: "experience/:slug", element: <ExperienceDetailPage /> },
        { path: "about", element: <Navigate replace to={base + "#about"} /> },
        { path: "beyond-work", element: <BeyondWorkPage /> },
        { path: "atlas", element: <AtlasPage /> },
        { path: "status", element: <StatusPage /> },
        { path: "lab", element: <LabPage /> },
        { path: "lab/:experiment", element: <LabPage /> },
        { path: "now", element: <NowPage /> },
        { path: "guestbook", element: <GuestbookPage /> },
        { path: "resume", element: <ResumePage /> },
        { path: "*", element: <NotFound /> },
      ],
    })),
  },
  {
    // Keep Tailwind's reset on the legacy pages only.
    lazy: async () => {
      await import("./index.css");
      return { element: <><Outlet /><ScrollRestoration /></> };
    },
    children: [
      { path: "photos", lazy: async () => ({ Component: (await import("./PhotoGallery")).default }) },
      { path: "blog", lazy: async () => ({ Component: (await import("./Blog")).default }) },
      { path: "vp", lazy: async () => ({ Component: (await import("./Apple")).default }) },
    ],
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
    {collectAnalytics && <Analytics />}
  </StrictMode>,
);
