import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CourseTemplate } from "../lib/courseTemplates.ts";
import { useActiveCourse } from "./useActiveCourse.tsx";
import { notify } from "../lib/notifications.ts";

export interface TemplateInstallProgress {
  percent: number;
  stage: string;
}

/**
 * Installs a base course template as a brand-new course (never writes into an
 * existing one) and makes it the active course. Each template ships as one
 * `.qb` (built by `scripts/build-template-bundles.mjs`) carrying the course
 * structure and all of its questions, so install is a single fetch and one
 * atomic apply: an interrupted install leaves no partial course behind.
 */
export function useInstallTemplate() {
  const qc = useQueryClient();
  const { setCourseId } = useActiveCourse();
  const [progress, setProgress] = useState<TemplateInstallProgress | null>(null);

  const mutation = useMutation({
    mutationFn: async (template: CourseTemplate) => {
      const report = (percent: number, stage: string) => setProgress({ percent, stage });
      // Lazy so the bundle importer (and jszip) stays out of the main chunk.
      report(4, `Preparing ${template.name}`);
      const { parseCourseBundle, applyCourseBundle } = await import("../lib/exchange.ts");
      const base = import.meta.env.BASE_URL ?? "/";
      report(10, "Downloading the course bundle");
      const res = await fetch(`${base}templates/hsc/${template.id}/${template.id}.qb`);
      if (!res.ok) throw new Error("This template's course file is unavailable.");
      const blob = await res.blob();
      report(23, "Reading the course bundle");
      const bundle = await parseCourseBundle(new File([blob], `${template.id}.qb`));
      report(30, "Building the course structure");
      const courseId = await applyCourseBundle(bundle, "new", undefined, (value) => {
        const stage = value < 25
          ? "Building the course structure"
          : value < 82
            ? "Importing questions"
            : value < 95
              ? "Saving images and study data"
              : "Finishing course setup";
        report(30 + value * 0.65, stage);
      });
      report(97, "Refreshing your course library");
      await qc.invalidateQueries({ queryKey: ["courses"] });
      setCourseId(courseId);
      await qc.invalidateQueries({ queryKey: ["questions", courseId] });
      await qc.invalidateQueries({ queryKey: ["question-counts", courseId] });
      report(100, "Opening your new course");
      return courseId;
    },
    onSuccess: (_courseId, template) => notify(`Course "${template.name}" added`, "success"),
    onError: (err) =>
      notify(
        "Could not add template",
        "error",
        err instanceof Error
          ? err.message
          : String(err || "Failed to install the course template.")
      ),
  });

  return { ...mutation, progress };
}
