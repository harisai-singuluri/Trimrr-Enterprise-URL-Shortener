import "./App.css";
import {Suspense, lazy} from "react";
import {RouterProvider, createBrowserRouter} from "react-router-dom";
import UrlProvider from "./context";

import AppLayout from "./layouts/app-layout";
import RequireAuth from "./components/require-auth";

const RedirectLink = lazy(() => import("./pages/redirect-link"));
const LandingPage = lazy(() => import("./pages/landing"));
const Dashboard = lazy(() => import("./pages/dashboard"));
const LinkPage = lazy(() => import("./pages/link"));
const Auth = lazy(() => import("./pages/auth"));
const UnlockPage = lazy(() => import("./pages/unlock"));
const QrStudioPage = lazy(() => import("./pages/qr-studio"));
const FeaturesPage = lazy(() => import("./pages/features"));

function RouteLoader() {
  return (
    <div
      className="min-h-[60vh] w-full bg-white flex flex-col items-center justify-center gap-3 px-4"
      role="status"
      aria-live="polite"
    >
      <div className="w-8 h-8 rounded-full border-2 border-slate-200 border-t-indigo-600 animate-spin" />
      <span className="text-xs font-medium text-slate-400 tracking-wide">
        Loading...
      </span>
    </div>
  );
}

const withSuspense = (element) => (
  <Suspense fallback={<RouteLoader />}>{element}</Suspense>
);

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      {
        path: "/",
        element: withSuspense(<LandingPage />),
      },
      {
        path: "/qr-studio",
        element: withSuspense(<QrStudioPage />),
      },
      {
        path: "/features",
        element: withSuspense(<FeaturesPage />),
      },
      {
        path: "/auth",
        element: withSuspense(<Auth />),
      },
      {
        path: "/dashboard",
        element: (
          <RequireAuth>
            {withSuspense(<Dashboard />)}
          </RequireAuth>
        ),
      },
      {
        path: "/link/:id",
        element: (
          <RequireAuth>
            {withSuspense(<LinkPage />)}
          </RequireAuth>
        ),
      },
      {
        path: "/unlock/:id",
        element: withSuspense(<UnlockPage />),
      },
      {
        path: "/:id",
        element: withSuspense(<RedirectLink />),
      },
    ],
  },
]);

function App() {
  return (
    <UrlProvider>
      <RouterProvider router={router} />
    </UrlProvider>
  );
}

export default App;
