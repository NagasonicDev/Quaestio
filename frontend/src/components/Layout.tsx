import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useIsFetching } from "@tanstack/react-query";
import {
  AlertCircle,
  BookOpen,
  Brain,
  Check,
  ChevronRight,
  FileText,
  Info,
  LayoutDashboard,
  Library,
  Menu,
  Moon,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Timer,
  Upload,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "../lib/utils.ts";
import { useTheme } from "../hooks/useTheme.ts";
import { CourseSelector } from "./CourseSelector.tsx";
import { RecentQuestionsSidebar } from "./RecentQuestionsSidebar.tsx";
import { SaveFailureBanner, SaveStatusIndicator } from "./SaveStatus.tsx";
import { Button } from "./ui/button.tsx";
import { useActiveCourse } from "../hooks/useActiveCourse.tsx";
import { dismissTestGeneration, useTestGenerationTask } from "../lib/testGenerationTask.ts";
import { dismissNotification, useNotifications } from "../lib/notifications.ts";
import { navTourTarget } from "../lib/tour.ts";

const CourseOnboardingFallback = lazy(() =>
  import("./CourseOnboarding.tsx").then((m) => ({ default: m.CourseOnboarding }))
);

type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean };
type NavGroup = { id: string; label: string; items: NavItem[] };

const NAV_GROUPS: NavGroup[] = [
  {
    id: "study",
    label: "Study",
    items: [
      { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
      { to: "/practice", label: "Practice", icon: Brain },
      { to: "/quiz", label: "Timed quiz", icon: Timer },
      { to: "/test-generator", label: "Test generator", icon: FileText },
    ],
  },
  {
    id: "bank",
    label: "Question bank",
    items: [
      { to: "/browse", label: "Browse questions", icon: BookOpen },
      { to: "/import", label: "Import questions", icon: Upload },
      { to: "/templates", label: "Templates", icon: Library },
    ],
  },
  {
    id: "course",
    label: "Course",
    items: [
      { to: "/course-settings", label: "Course settings", icon: SlidersHorizontal },
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

const FIRST_RUN_NAV_GROUPS: NavGroup[] = [
  {
    id: "start",
    label: "Get started",
    items: [
      { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
      { to: "/add-course", label: "Create a course", icon: Sparkles },
      { to: "/templates", label: "Templates", icon: Library },
    ],
  },
  {
    id: "preferences",
    label: "Preferences",
    items: [{ to: "/settings", label: "Settings", icon: Settings }],
  },
];

const BRAND_MARK_SRC = "/quaestio-mark.svg";

function SidebarNavigation({ groups, onNavigate }: { groups: NavGroup[]; onNavigate: () => void }) {
  return (
    <nav className="sidebar-nav" aria-label="Main">
      {groups.map((group) => (
        <div key={group.id} className="sidebar-nav-group">
          <div className="sidebar-nav-heading">
            <span>{group.label}</span>
            <span className="sidebar-nav-rule" aria-hidden="true" />
          </div>
          <div className="sidebar-nav-items">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  data-tour={navTourTarget(item.to)}
                  onClick={onNavigate}
                  className={({ isActive }) => cn("sidebar-link", isActive && "sidebar-link-active")}
                >
                  <Icon className="sidebar-link-icon" aria-hidden="true" />
                  <span>{item.label}</span>
                  <ChevronRight className="sidebar-link-arrow" aria-hidden="true" />
                </NavLink>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

function BrandLockup({ compact = false }: { compact?: boolean }) {
  return (
    <span className={cn("brand-lockup", compact && "brand-lockup-compact")}>
      <img className="brand-mark" src={BRAND_MARK_SRC} alt="" aria-hidden="true" />
      <span className="brand-copy">
        <span className="brand-wordmark">
          Quaestio<span className="brand-wordmark-dot" aria-hidden="true">.</span>
        </span>
        {!compact && <span className="brand-tagline">question bank · study workspace</span>}
      </span>
    </span>
  );
}

function SidebarBrand({ onNavigate }: { onNavigate: () => void }) {
  return (
    <Link to="/" className="sidebar-brand" onClick={onNavigate} aria-label="Quaestio home">
      <BrandLockup />
    </Link>
  );
}

function Sidebar({
  groups,
  courseId,
  theme,
  toggleTheme,
  onNavigate,
}: {
  groups: NavGroup[];
  courseId: string | null;
  theme: "light" | "dark";
  toggleTheme: () => void;
  onNavigate: () => void;
}) {
  return (
    <aside className="app-sidebar" aria-label="Quaestio workspace">
      <div className="sidebar-inner">
        <SidebarBrand onNavigate={onNavigate} />

        <div className="sidebar-course">
          <div className="sidebar-course-kicker">
            <span className="sidebar-course-dot" aria-hidden="true" />
            {courseId ? "Current course" : "Your workspace"}
          </div>
          <CourseSelector inMenu compact />
        </div>

        <SidebarNavigation groups={groups} onNavigate={onNavigate} />

        <div className="sidebar-spacer" />
        <div className="sidebar-footer">
          <div className="sidebar-footer-row">
            <div className="sidebar-save-status">
              <span className="sidebar-footer-label">On this device</span>
              <SaveStatusIndicator />
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="sidebar-theme-button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            >
              {theme === "light" ? <Sun /> : <Moon />}
            </Button>
          </div>
          <p className="sidebar-local-note">Private by default. Export a backup whenever you need one.</p>
        </div>
      </div>
    </aside>
  );
}

export function Layout() {
  const { courseId } = useActiveCourse();
  const navGroups = courseId ? NAV_GROUPS : FIRST_RUN_NAV_GROUPS;
  const location = useLocation();
  const { theme, toggle } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const menuPanelRef = useRef<HTMLDivElement | null>(null);
  const isFetching = useIsFetching() > 0;
  const generationTask = useTestGenerationTask();
  const notifications = useNotifications();

  useEffect(() => {
    if (!mobileOpen) return;
    menuPanelRef.current
      ?.querySelector<HTMLElement>("a, button, input, select, textarea")
      ?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.classList.toggle("sidebar-drawer-open", mobileOpen);
    return () => document.body.classList.remove("sidebar-drawer-open");
  }, [mobileOpen]);

  const generationProgress = generationTask
    ? generationTask.phase === "paper"
      ? 22 + (generationTask.questionCount ? generationTask.completedQuestions / generationTask.questionCount : 0) * 56
      : generationTask.phase === "preview"
        ? 78 + (generationTask.questionCount ? generationTask.completedQuestions / generationTask.questionCount : 0) * 17
        : ({ selecting: 4, hydrating: 12, saving: 96 }[generationTask.phase] ?? 4)
    : 0;

  const closeMobile = () => setMobileOpen(false);

  return (
    <div className="app-shell min-h-screen bg-background text-foreground font-sans">
      <div className="global-loading-track" aria-hidden="true">
        {isFetching && <div className="global-loading-bar" />}
      </div>

      <div className="mobile-topbar">
        <button
          ref={menuButtonRef}
          type="button"
          className="mobile-menu-button"
          aria-expanded={mobileOpen}
          aria-controls="site-sidebar"
          onClick={() => setMobileOpen((open) => !open)}
        >
          {mobileOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          <span>{mobileOpen ? "Close" : "Menu"}</span>
        </button>
        <Link to="/" className="mobile-wordmark" onClick={closeMobile} aria-label="Quaestio home">
          <BrandLockup compact />
        </Link>
        <div className="mobile-topbar-actions">
          <SaveStatusIndicator />
          <Button
            variant="ghost"
            size="icon"
            className="mobile-theme-button"
            onClick={toggle}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          >
            {theme === "light" ? <Sun /> : <Moon />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <button
          type="button"
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={closeMobile}
        />
      )}

      <div id="site-sidebar" ref={menuPanelRef} className={cn(mobileOpen && "app-sidebar-open")}>
        <Sidebar
          groups={navGroups}
          courseId={courseId}
          theme={theme}
          toggleTheme={toggle}
          onNavigate={closeMobile}
        />
      </div>

      <div className="app-main">
        <SaveFailureBanner />

        {generationTask && (
          <div className="generation-banner sticky z-30 border-b border-border bg-surface px-4 py-2.5 shadow-sm sm:px-5" role="status" aria-live="polite">
            <div className="mx-auto flex max-w-[1500px] items-center gap-3">
              <div className="min-w-0 flex-1">
                <Link to="/test-generator" className="flex items-center gap-2 text-sm font-medium hover:underline">
                  {generationTask.status === "running" ? (
                    <><span className="h-2 w-2 shrink-0 rounded-full bg-accent-foreground" />Generating your test…</>
                  ) : generationTask.status === "complete" ? (
                    <><Check className="h-4 w-4 shrink-0 text-success" />Your test is ready</>
                  ) : (
                    <><span className="h-2 w-2 shrink-0 rounded-full bg-destructive" />Test generation failed</>
                  )}
                </Link>
                <p className="truncate text-xs text-muted-foreground">
                  {generationTask.status === "running"
                    ? `${generationTask.phase === "paper" ? "Building paper" : generationTask.phase === "preview" ? "Preparing preview" : generationTask.phase === "saving" ? "Saving files" : generationTask.phase === "hydrating" ? "Loading questions" : "Selecting questions"}${generationTask.questionCount ? ` · ${generationTask.completedQuestions}/${generationTask.questionCount} questions` : ""}`
                    : generationTask.status === "complete"
                      ? `${generationTask.result?.title ?? "Generated test"} · Open Test Generator to download or preview`
                      : generationTask.error ?? "Open Test Generator for details"}
                </p>
              </div>
              {generationTask.status === "running" && (
                <div className="hidden w-40 sm:block">
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-accent-foreground transition-[width]" style={{ width: `${generationProgress}%` }} />
                  </div>
                </div>
              )}
              {generationTask.status !== "running" && (
                <Button variant="ghost" size="icon" aria-label="Dismiss test generation notice" onClick={dismissTestGeneration}>
                  <X />
                </Button>
              )}
            </div>
          </div>
        )}

        <div className="app-content-wrap">
          <div className={cn("app-content-grid", courseId && "lg:grid-cols-[238px_minmax(0,1fr)]")}>
            {courseId && <RecentQuestionsSidebar variant="rail" />}
            <main className="min-w-0">
              {!courseId && !["/", "/add-course", "/templates", "/marking-trial"].includes(location.pathname) ? (
                <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
                  <CourseOnboardingFallback />
                </Suspense>
              ) : (
                <Outlet />
              )}
              {courseId && <RecentQuestionsSidebar variant="inline" />}
            </main>
          </div>
        </div>
      </div>

      <div className="fixed bottom-5 right-5 z-[100] flex w-[min(24rem,calc(100vw-2.5rem))] flex-col gap-2">
        {notifications.map((item) => {
          const isProgress = item.tone === "progress";
          const Icon = item.tone === "error" ? AlertCircle : item.tone === "success" ? Check : Info;
          return (
            <div key={item.id} className={`overflow-hidden rounded-xl border bg-card shadow-xl ${item.tone === "error" ? "border-destructive/60" : "border-border"}`} role={item.tone === "error" ? "alert" : "status"} aria-live={item.tone === "error" ? "assertive" : "polite"}>
              <div className="flex items-start gap-3 p-4">
                <Icon className={`mt-0.5 size-4 shrink-0 ${item.tone === "error" ? "text-destructive" : item.tone === "success" ? "text-success" : "text-muted-foreground"}`} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{item.title}</p>
                  {item.message && <p className="mt-1 whitespace-pre-line text-xs text-muted-foreground">{item.message}</p>}
                  {isProgress && <p className="mt-1 font-mono text-xs tabular-nums text-muted-foreground">{Math.round(item.progress ?? 0)}%</p>}
                </div>
                {!isProgress && <button type="button" aria-label="Dismiss notification" onClick={() => dismissNotification(item.id)} className="-mr-1 -mt-1 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"><X className="size-4" /></button>}
              </div>
              {isProgress && (
                <div className="h-1.5 w-full bg-muted" role="progressbar" aria-label={`${item.title} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(item.progress ?? 0)}>
                  <div className="h-full bg-primary transition-[width] duration-150" style={{ width: `${item.progress ?? 0}%` }} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
