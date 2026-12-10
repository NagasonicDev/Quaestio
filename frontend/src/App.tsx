import { HashRouter, Routes, Route, useLocation } from "react-router-dom";
import { Suspense, lazy, useEffect, useState } from "react";
import { flush, subscribeExternalChange } from "./lib/db/sqlite.ts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CourseProvider } from "./hooks/useActiveCourse.tsx";
import { ConfirmProvider } from "./components/ui/modal.tsx";
import { TourProvider, ImportTourProvider } from "./components/Tour.tsx";
import { Layout } from "./components/Layout.tsx";
import { ErrorBoundary } from "./components/ErrorBoundary.tsx";
import { GlossaryProvider } from "./components/GlossaryProvider.tsx";
import { LoadingScreen } from "./components/system.tsx";
const Dashboard = lazy(() => import("./pages/Dashboard.tsx").then((m) => ({ default: m.Dashboard })));
const Browser = lazy(() => import("./pages/Browser.tsx").then((m) => ({ default: m.Browser })));
const Practice = lazy(() => import("./pages/Practice.tsx").then((m) => ({ default: m.Practice })));
const Quiz = lazy(() => import("./pages/Quiz.tsx").then((m) => ({ default: m.Quiz })));
const TestGenerator = lazy(() => import("./pages/TestGenerator.tsx").then((m) => ({ default: m.TestGenerator })));
const QuestionDetail = lazy(() => import("./pages/QuestionDetail.tsx").then((m) => ({ default: m.QuestionDetail })));
const Import = lazy(() => import("./pages/Import.tsx").then((m) => ({ default: m.Import })));
const CourseSettings = lazy(() => import("./pages/CourseSettings.tsx").then((m) => ({ default: m.CourseSettings })));
const Settings = lazy(() => import("./pages/Settings.tsx").then((m) => ({ default: m.Settings })));
const AddCourse = lazy(() => import("./pages/AddCourse.tsx").then((m) => ({ default: m.AddCourse })));
const Templates = lazy(() => import("./pages/Templates.tsx").then((m) => ({ default: m.Templates })));

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

function RouteAnalytics() {
  const location = useLocation();
  useEffect(() => {
    void flush();
  }, [location.pathname, location.search]);
  return null;
}

export default function App() {
  const [newerData, setNewerData] = useState(false);
  useEffect(() => subscribeExternalChange(() => setNewerData(true)), []);
  return (
    <QueryClientProvider client={queryClient}>
      <ConfirmProvider>
        <CourseProvider>
          <HashRouter>
            <RouteAnalytics />
            {newerData && (
              <div
                role="alert"
                className="fixed left-0 right-0 top-0 z-50 flex items-center justify-between gap-3 border-b border-border bg-background px-4 py-2 text-sm shadow"
              >
                <span>Newer data is available from another tab. Reload to use it.</span>
                <button
                  type="button"
                  className="rounded-md border border-border px-3 py-1 text-sm font-medium transition-colors hover:bg-hover-surface"
                  onClick={() => window.location.reload()}
                >
                  Reload
                </button>
              </div>
            )}
            <ErrorBoundary>
            <Suspense fallback={<LoadingScreen title="Opening Quaestio…" detail="Loading the next part of your study workspace." />}>
              <Routes>
                <Route element={<TourProvider><ImportTourProvider><GlossaryProvider><Layout /></GlossaryProvider></ImportTourProvider></TourProvider>}>
                  <Route index element={<Dashboard />} />
                  <Route path="browse" element={<Browser />} />
                  <Route path="practice" element={<Practice />} />
                  <Route path="quiz" element={<Quiz />} />
                  <Route path="test-generator" element={<TestGenerator />} />
                  <Route path="questions/:questionId" element={<QuestionDetail />} />
                  <Route path="import" element={<Import />} />
                  <Route path="course-settings" element={<CourseSettings />} />
                  <Route path="settings" element={<Settings />} />
                  <Route path="add-course" element={<AddCourse />} />
                  <Route path="templates" element={<Templates />} />
                </Route>
              </Routes>
            </Suspense>
            </ErrorBoundary>
          </HashRouter>
        </CourseProvider>
      </ConfirmProvider>
    </QueryClientProvider>
  );
}
