import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, type ImportResponse } from "../api/client.ts";
import { useActiveCourse } from "../hooks/useActiveCourse.tsx";
import { useCourseConfig } from "../hooks/useCourseConfig.ts";
import { LoadingOverlay, PageHeader, Panel, PanelHead, Meta } from "../components/system.tsx";
import { Button } from "../components/ui/button.tsx";
import { Upload, FileJson } from "lucide-react";
import { deleteUnclaimedAssetBlobs } from "../lib/assets.ts";
import { beginHeavyTask, endHeavyTask } from "../lib/db/sqlite.ts";
import { notify } from "../lib/notifications.ts";
import { parseQuestionBundleBlob } from "../lib/questionBundle.ts";

export function Import() {
  const { courseId } = useActiveCourse();
  const { data: config } = useCourseConfig(courseId);
  const qc = useQueryClient();

  const [fileNames, setFileNames] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importStage, setImportStage] = useState("Preparing question import");
  const [results, setResults] = useState<Array<{ name: string; result: ImportResponse }>>([]);

  async function handleFiles(files: FileList | null) {
    if (!files?.length || !courseId) return;
    const selected = Array.from(files);
    setFileNames(selected.map((file) => file.name));
    setResults([]);
    setImporting(true);
    setImportProgress(0);
    setImportStage(`Preparing ${selected.length} file${selected.length === 1 ? "" : "s"}`);
    beginHeavyTask();
    const nextResults: Array<{ name: string; result: ImportResponse }> = [];
    const nextErrors: Array<{ name: string; error: string }> = [];
    try {
      for (const [index, file] of selected.entries()) {
        const start = (index / selected.length) * 100;
        const finish = ((index + 1) / selected.length) * 100;
        setImportProgress(start);
        setImportStage(`Reading ${file.name}`);
        let parsed: Record<string, any> | null = null;
        try {
          parsed = file.name.toLowerCase().endsWith(".qbx")
            ? await parseQuestionBundleBlob(file)
            : JSON.parse(await file.text());
          setImportProgress(start + (finish - start) * 0.45);
          setImportStage(`Adding questions from ${file.name}`);
          const res = await api.importJson(courseId, parsed!);
          nextResults.push({ name: file.name, result: res });
          setImportProgress(finish);
          if (res.imported_count > 0) {
            qc.invalidateQueries({ queryKey: ["questions", courseId] });
            qc.invalidateQueries({ queryKey: ["question-counts", courseId] });
          }
        } catch (e) {
          // A .qbx import writes image blobs before the questions; if the import
          // fails, drop any blob no question claimed so they do not leak.
          if (parsed?.assetIds?.length) await deleteUnclaimedAssetBlobs(parsed.assetIds);
          nextErrors.push({
            name: file.name,
            error: e instanceof Error ? e.message : "Import failed — check the file is valid JSON or a .qbx bundle in the expected format",
          });
        }
      }
      setResults(nextResults);
      const importedCount = nextResults.reduce((sum, item) => sum + item.result.imported_count, 0);
      if (nextResults.length || nextErrors.length) {
        const importedPart = nextResults.length ? `${importedCount} question${importedCount === 1 ? "" : "s"} imported.` : "";
        const errorPart = nextErrors.length ? nextErrors.map(({ name, error }) => `${name}: ${error}`).join("\n") : "";
        const message = [importedPart, errorPart].filter(Boolean).join("\n");
        notify(
          nextErrors.length ? "Some question files could not be imported" : "Question import complete",
          nextErrors.length ? "error" : "success",
          message,
        );
      }
    } finally {
      endHeavyTask();
      setImporting(false);
      setImportProgress(0);
      setImportStage("Preparing question import");
    }
  }

  if (!courseId || !config) {
    return <p className="text-sm text-muted-foreground">Select a course to import questions into.</p>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {importing && (
        <LoadingOverlay
          title={importStage}
          detail={`${fileNames.length} file${fileNames.length === 1 ? "" : "s"} are being validated and added to ${config.name}.`}
          progress={importProgress}
        />
      )}
      <PageHeader
        eyebrow="Bulk intake"
        title="Import questions"
        description="Import questions from an AI-generated JSON file or a question-only .qbx bundle."
      />

      <Panel>
        <PanelHead title="Question import" note={`Target course: ${config.name}`} />
        <ol className="grid gap-0 p-5 sm:grid-cols-2">
          <li className="border-b border-border pb-4 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-5">
            <Meta>JSON workflow · Step 01</Meta>
            <h3 className="mt-2 font-display text-lg font-semibold">Prepare with the course skill</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Download the skill file in Course Settings, then give it and your source document to an AI assistant to
              produce the import JSON.
            </p>
          </li>
          <li className="pt-4 sm:pl-5 sm:pt-0">
            <Meta>JSON workflow · Step 02</Meta>
            <h3 className="mt-2 font-display text-lg font-semibold">Upload the JSON output</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              JSON questions are validated independently. A .qbx bundle imports its editable question data and
              packaged images into this course.
            </p>
          </li>
        </ol>
      </Panel>

      <Panel className="p-6">
        <label
          data-tour="import-upload"
          className="grid min-h-48 cursor-pointer place-items-center rounded-lg border border-dashed border-border bg-surface/40 p-6 text-center"
        >
          <input
            type="file"
            accept=".json,.qbx,application/json,application/zip"
            multiple
            className="sr-only"
            disabled={importing}
            onChange={(e) => handleFiles(e.target.files)}
          />
          <div>
            <Upload className="mx-auto mb-3 size-7 text-accent-foreground" />
            {importing ? (
              <h2 className="font-display text-xl font-semibold">Importing…</h2>
            ) : fileNames.length ? (
              <h2 className="font-display text-xl font-semibold">{fileNames.length} file{fileNames.length === 1 ? "" : "s"} selected</h2>
            ) : (
              <h2 className="font-display text-xl font-semibold">Choose a JSON file</h2>
            )}
            <p className="mt-1 text-sm text-muted-foreground">
              {fileNames.length ? fileNames.join(", ") : "Choose one or more JSON files or .qbx question bundles."}
            </p>
            <Button className="mt-4" asChild>
              <span>
                <FileJson />
                Browse files
              </span>
            </Button>
          </div>
        </label>
      </Panel>

      {results.map(({ name, result }) => {
        const detailItems = result.results.filter((r) => r.status === "error" || r.warnings.length > 0);
        return (
          <Panel key={`${result.import_job_id}-${name}`}>
            <PanelHead title={`Import summary · ${name}`} note={`Job ${result.import_job_id ?? ""}`} />
          <div className="grid grid-cols-2 border-b border-border text-center">
            <div className="col-span-1 p-5">
              <Meta>Imported</Meta>
              <p className="mt-1 font-display text-4xl font-semibold text-success">{result.imported_count}</p>
            </div>
            <div className="border-l border-border p-5">
              <Meta>Rejected</Meta>
              <p className="mt-1 font-display text-4xl font-semibold text-destructive">{result.error_count}</p>
            </div>
            <div className="p-5 text-xs text-muted-foreground sm:col-span-2">
              {result.imported_count} question{result.imported_count === 1 ? "" : "s"} imported
              {result.error_count > 0 ? `, ${result.error_count} rejected` : " without issues"}.
            </div>
          </div>

          {result.warnings.length > 0 && (
            <div className="space-y-1 border-b border-border bg-accent/30 px-5 py-4 text-sm text-accent-foreground">
              {result.warnings.map((w, i) => (
                <p key={i}>{w}</p>
              ))}
            </div>
          )}

          {detailItems.length > 0 && (
            <div className="divide-y divide-border">
              {detailItems.map((r) => (
                <div key={r.index} className="grid gap-1 px-5 py-4 sm:grid-cols-[130px_90px_1fr]">
                  <span className="font-mono text-xs text-muted-foreground">Q{r.index + 1}</span>
                  <Meta className={r.status === "error" ? "text-destructive" : "text-accent-foreground"}>
                    {r.status === "error" ? "Rejected" : "Warnings"}
                  </Meta>
                  <div className="space-y-1 text-sm text-muted-foreground">
                    {r.errors.map((e, i) => (
                      <p key={i} className="text-destructive">{e}</p>
                    ))}
                    {r.warnings.map((w, i) => (
                      <p key={i}>{w}</p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          </Panel>
        );
      })}

      <p className="pt-2 text-xs text-muted-foreground">
        Prefer to add questions one at a time? Use <strong>Course Settings → Questions → Add question</strong>.
      </p>
    </div>
  );
}
