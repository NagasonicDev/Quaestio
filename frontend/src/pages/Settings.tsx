import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { BookOpen, Pencil, Trash2 } from "lucide-react";
import { useTheme } from "../hooks/useTheme.ts";
import { useActiveCourse } from "../hooks/useActiveCourse.tsx";
import { useCourseConfig } from "../hooks/useCourseConfig.ts";
import { PageHeader, Panel } from "../components/system.tsx";
import { Switch } from "../components/ui/switch.tsx";
import { Button } from "../components/ui/button.tsx";
import { useConfirm } from "../components/ui/modal.tsx";
import { clearAllData, databaseSizeBytes, flush } from "../lib/db/sqlite.ts";
import { clearQuestions } from "../lib/data.ts";
import { describeStoragePersistence, requestPersistentStorage } from "../lib/storage.ts";
import { renameInstitutionInSessionFilters } from "../lib/filterState.ts";
import { api } from "../api/client.ts";
import { Input } from "../components/ui/input.tsx";
import { StudySettings } from "../components/StudySettings.tsx";
import { useTour, useImportTour } from "../components/Tour.tsx";
import { notify } from "../lib/notifications.ts";

export function Settings() {
  const { theme, toggle } = useTheme();
  const { start } = useTour();
  const { start: startImportTour } = useImportTour();
  const { courseId, setCourseId } = useActiveCourse();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const { data: config } = useCourseConfig(courseId);
  const [persistence, setPersistence] = useState<boolean | null>(null);
  const dbBytes = databaseSizeBytes();
  useEffect(() => {
    let cancelled = false;
    void requestPersistentStorage().then((value) => {
      if (!cancelled) setPersistence(value);
    });
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader
        eyebrow="Preferences"
        title="Settings"
        description="Appearance and local preferences for Quaestio."
      />

      <Panel>
        <div className="flex items-center justify-between p-5">
          <div className="max-w-prose">
            <p className="font-medium">Dark theme</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Reduce glare while practising long sessions.
            </p>
          </div>
          <Switch checked={theme === "dark"} onCheckedChange={() => toggle()} />
        </div>
      </Panel>

      <Panel>
        <div className="flex items-center justify-between gap-4 p-5">
          <div className="max-w-prose">
            <p className="font-medium">Replay the tour</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Walk through the main features again — hands-on, starting from the Overview.
            </p>
          </div>
          <Button variant="outline" onClick={start}>
            Start tour
          </Button>
        </div>
      </Panel>

      <Panel>
        <div className="flex items-center justify-between gap-4 p-5">
          <div className="max-w-prose">
            <p className="font-medium">Replay the import tutorial</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Walk through how to turn a past paper into questions for this course.
            </p>
          </div>
          <Button variant="outline" onClick={startImportTour}>
            Start tutorial
          </Button>
        </div>
      </Panel>

      <Panel>
         <div className="max-w-prose p-5">
           <p className="font-medium">Storage persistence</p>
           <p className="mt-1 max-w-prose text-sm text-muted-foreground">{describeStoragePersistence(persistence)}</p>
           {dbBytes > 0 && (
             <p className="mt-1 text-sm text-muted-foreground">
               Database size: {(dbBytes / 1048576).toFixed(1)} MB
               {dbBytes > 25 * 1048576 ? " — large; saving will get slower" : ""}
             </p>
           )}
         </div>
       </Panel>

       <Panel>
         <div className="p-5">
           <div className="flex items-center gap-3">
             <div className="grid size-10 place-items-center rounded-md bg-primary text-primary-foreground">
               <BookOpen className="size-5" />
             </div>
            <div className="max-w-prose">
              <p className="font-medium">{config?.name ?? "None selected"}</p>
              <p className="text-xs text-muted-foreground">
                {config ? config.hierarchy.map((l) => l.label).join(" → ") : "No active course"}
              </p>
            </div>
          </div>
          <div className="mt-5 border-t border-border pt-4">
            <p className="label">Hierarchy labels</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {config?.hierarchy.map((l, i) => (
                <span
                  key={l.level_index}
                  className="rounded-md bg-secondary px-2.5 py-1.5 text-xs"
                >
                  <span className="mr-2 font-mono text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                  {l.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Panel>

      <StudySettings courseId={courseId} />

      <InstitutionManager courseId={courseId} />

      <p className="max-w-prose text-xs text-muted-foreground">
        Appearance, the review schedule, and what practice keeps are above. Your course data stays on
        this device and is never shared; the app may send anonymous usage statistics, but there is no
        account to configure and no sync to wait for.
      </p>

      <Panel>
        <div className="divide-y divide-border">
          <div className="flex items-center justify-between gap-4 p-5">
            <div className="max-w-prose">
              <p className="font-medium text-destructive">Clear questions for this course</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Questions and attempts for this course, images, imports and generated tests are
                deleted. Course structure and settings stay untouched. Export a backup first if you
                might want to keep them.
              </p>
            </div>
            <Button
              variant="destructive"
              onClick={async () => {
                const ok = await confirm({
                  title: "Clear all questions?",
                  description:
                    "Every question, image, practice history entry, review schedule and generated test for this course is deleted. Course structure and settings are kept. This cannot be undone.",
                  confirmLabel: "Clear questions",
                  destructive: true,
                });
                if (!ok) return;
                if (!courseId) {
                  notify("No course selected", "error", "Select a course before clearing its questions.");
                  return;
                }
                try {
                  await clearQuestions(courseId);
                  await flush();
                  window.location.reload();
                } catch (err) {
                  notify("Could not clear questions", "error", `${err instanceof Error ? err.message : String(err)} Nothing was cleared — try again.`);
                }
              }}
            >
              <Trash2 />
              Clear questions
            </Button>
          </div>
          <div className="flex items-center justify-between gap-4 p-5">
            <div className="max-w-prose">
              <p className="font-medium text-destructive">Clear everything</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Deletes all local data, including courses, course structure, questions and files. This
                cannot be undone. Export a backup first if you might want to keep anything.
              </p>
            </div>
            <Button
              variant="destructive"
              onClick={async () => {
                const ok = await confirm({
                  title: "Delete everything on this device?",
                  description:
                    "All courses, structure, questions, images, practice history and settings stored by this browser are deleted. Nothing is recoverable afterwards. Export a backup first if you might want it.",
                  confirmLabel: "Delete everything",
                  destructive: true,
                });
                if (!ok) return;
                try {
                  await clearAllData();
                  setCourseId(null);
                  queryClient.clear();
                  navigate("/");
                } catch (err) {
                  notify("Could not clear local data", "error", `${err instanceof Error ? err.message : String(err)} Nothing was removed — try again.`);
                }
              }}
            >
              <Trash2 />
              Clear everything
            </Button>
          </div>
        </div>
      </Panel>
    </div>
  );
}

function InstitutionManager({ courseId }: { courseId: string | null }) {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ["question-source-options", courseId],
    queryFn: () => api.questionSourceOptions(courseId as string),
    enabled: !!courseId,
  });
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingName, setSavingName] = useState<string | null>(null);

  async function rename(currentName: string) {
    const nextName = (drafts[currentName] ?? currentName).trim();
    if (!courseId || !nextName || nextName === currentName) return;
    setSavingName(currentName);
    try {
      await api.renameInstitution(courseId, currentName, nextName);
      renameInstitutionInSessionFilters(courseId, currentName, nextName);
      try {
        const saved = JSON.parse(localStorage.getItem("qb-browser-state") ?? "{}") as Record<string, any>;
        const years = saved[courseId]?.institutionYears;
        if (years && currentName in years) {
          const oldYears = Array.isArray(years[currentName]) ? years[currentName] as number[] : [];
          const newYears = Array.isArray(years[nextName]) ? years[nextName] as number[] : undefined;
          years[nextName] = newYears && newYears.length === 0 ? [] : oldYears.length === 0 ? [] : [...new Set([...(newYears ?? []), ...oldYears])];
          delete years[currentName];
        }
        localStorage.setItem("qb-browser-state", JSON.stringify(saved));
      } catch {
        // Renaming remains successful if saved browser preferences cannot be updated.
      }
      setDrafts((prev) => { const next = { ...prev, [nextName]: nextName }; delete next[currentName]; return next; });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["question-source-options", courseId] }),
        queryClient.invalidateQueries({ queryKey: ["questions"] }),
        queryClient.invalidateQueries({ queryKey: ["question"] }),
      ]);
      notify("Institution renamed", "success", `${currentName} → ${nextName}`);
    } catch (err) {
      notify("Could not rename institution", "error", `${err instanceof Error ? err.message : "Could not rename the institution."} The name was not changed — check the course is selected, then try again.`);
    } finally {
      setSavingName(null);
    }
  }

  return (
    <Panel>
      <div className="p-5">
        <h2 className="font-display text-lg font-semibold">Institutions</h2>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">Rename an institution to update every source and question currently grouped under it. Renaming only changes the label — question counts and review history stay attached.</p>
        {!courseId ? <p className="mt-4 max-w-prose text-sm text-muted-foreground">Select a course to manage its institutions. Choose one from the course menu in the header.</p> : !data?.institutions.length ? <p className="mt-4 max-w-prose text-sm text-muted-foreground">No institutions found yet. Institutions appear here once questions in this course record a source school — import with source details or edit a question&rsquo;s source, then return to rename it.</p> : <div className="mt-4 divide-y divide-border">{data.institutions.map(({ name, years }, index) => {
          const value = drafts[name] ?? name;
          const inputId = `institution-rename-${index}`;
          const disabled = savingName !== null || !value.trim() || value.trim() === name;
          const reason = savingName !== null
            ? "Saving the new name — wait for it to finish."
            : !value.trim()
              ? "Type a name to rename this institution."
              : value.trim() === name
                ? "Type a different name to enable renaming."
                : undefined;
          return <div key={name} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1 max-w-prose"><p className="text-sm font-medium">{name}</p><p className="text-xs text-muted-foreground">{years.length ? years.join(", ") : "Year not recorded"}</p></div>
            <div className="flex flex-col gap-1 sm:max-w-xs">
              <label className="label" htmlFor={inputId}>Rename to</label>
              <Input id={inputId} value={value} onChange={(event) => setDrafts((prev) => ({ ...prev, [name]: event.target.value }))} />
            </div>
            <Button size="sm" variant="outline" disabled={disabled} disabledReason={reason} loading={savingName === name} onClick={() => void rename(name)}>
              <Pencil />Rename
            </Button>
          </div>;
        })}</div>}
      </div>
    </Panel>
  );
}
