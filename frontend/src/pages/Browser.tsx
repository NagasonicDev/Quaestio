import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../api/client.ts";
import { formatQuestionType } from "../lib/questionTypes.ts";
import { useActiveCourse } from "../hooks/useActiveCourse.tsx";
import { useCourseConfig } from "../hooks/useCourseConfig.ts";
import { PageHeader, Panel, Meta, Pagination } from "../components/system.tsx";
import { FilterMenu } from "../components/FilterMenu.tsx";
import { SearchInput } from "../components/ui/input.tsx";
import { QuestionCardSkeleton } from "../components/ui/skeleton.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select.tsx";
import { flattenCounts } from "../components/NodeTree.tsx";
import { MathText } from "../components/MathText.tsx";
import { Button } from "../components/ui/button.tsx";
import { effectiveNodeFilterIds } from "../lib/nodeFilters.ts";
import { useQuestionFilterCounts } from "../hooks/useQuestionFilterCounts.ts";

const PAGE_SIZE = 20;
const BROWSE_STATE_KEY = "qb-browser-state";

interface BrowserState {
  courseId: string | null;
  selectedNodes: Set<string>;
  typeKeys: string[];
  difficulties: number[];
  selectedTag: string;
  institutionYears: Record<string, number[]>;
  search: string;
  sort: string;
  page: number;
}

function readBrowserState(courseId: string | null): BrowserState {
  const defaults: BrowserState = { courseId, selectedNodes: new Set(), typeKeys: [], difficulties: [], selectedTag: "", institutionYears: {}, search: "", sort: "created_desc", page: 1 };
  if (!courseId) return defaults;
  try {
    const saved = JSON.parse(localStorage.getItem(BROWSE_STATE_KEY) ?? "null");
    const value = saved?.[courseId];
    if (!value) return defaults;
    return {
      ...defaults,
      selectedNodes: new Set(Array.isArray(value.selectedNodes) ? value.selectedNodes : []),
      typeKeys: Array.isArray(value.typeKeys) ? value.typeKeys : [],
      difficulties: Array.isArray(value.difficulties) ? value.difficulties : [],
      selectedTag: typeof value.selectedTag === "string" ? value.selectedTag : "",
      institutionYears: value.institutionYears && typeof value.institutionYears === "object" ? value.institutionYears : {},
      search: typeof value.search === "string" ? value.search : "",
      sort: sortOptions.some((option) => option.value === value.sort) ? value.sort : "created_desc",
      page: Number.isInteger(value.page) && value.page > 0 ? value.page : 1,
    };
  } catch {
    return defaults;
  }
}

function writeBrowserState(state: BrowserState) {
  if (!state.courseId) return;
  try {
    const saved = JSON.parse(localStorage.getItem(BROWSE_STATE_KEY) ?? "{}") as Record<string, unknown>;
    saved[state.courseId] = {
      selectedNodes: [...state.selectedNodes], typeKeys: state.typeKeys, difficulties: state.difficulties,
      selectedTag: state.selectedTag, institutionYears: state.institutionYears, search: state.search, sort: state.sort, page: state.page,
    };
    localStorage.setItem(BROWSE_STATE_KEY, JSON.stringify(saved));
  } catch {
    // Keep browsing usable if storage is unavailable or full.
  }
}

const sortOptions = [
  { value: "created_desc", label: "Newest first" },
  { value: "created_asc", label: "Oldest first" },
  { value: "difficulty_asc", label: "Difficulty ↑" },
  { value: "difficulty_desc", label: "Difficulty ↓" },
  { value: "random", label: "Random" },
];

export function Browser() {
  const { courseId } = useActiveCourse();
  const { data: config } = useCourseConfig(courseId);

  const [storedState, setStoredState] = useState<BrowserState>(() => readBrowserState(courseId));
  const browserState = storedState.courseId === courseId ? storedState : readBrowserState(courseId);
  const { selectedNodes, typeKeys, difficulties, selectedTag, institutionYears, search, sort, page } = browserState;
  const [searchInput, setSearchInput] = useState(search);
  function updateState(patch: Partial<Omit<BrowserState, "courseId">>) {
    const next = { ...browserState, ...patch, courseId };
    setStoredState(next);
    writeBrowserState(next);
  }
  useEffect(() => {
    if (storedState.courseId !== courseId) {
      setStoredState(readBrowserState(courseId));
      return;
    }
    if (!courseId) return;
    writeBrowserState(storedState);
  }, [courseId, storedState.courseId, selectedNodes, typeKeys, difficulties, selectedTag, institutionYears, search, sort, page]);
  // Keep the field responsive: push the term into the query key (and storage)
  // only after typing pauses, instead of a query and a write per keystroke.
  useEffect(() => {
    if (searchInput === search) return;
    const timer = window.setTimeout(() => updateState({ page: 1, search: searchInput }), 150);
    return () => window.clearTimeout(timer);
  }, [searchInput]);
  // Cmd/Ctrl+K focuses search (standard palette chord; only that chord is intercepted).
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        const input = document.getElementById("browse-search-input");
        input?.focus();
        if (input instanceof HTMLInputElement) input.select();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);
  useEffect(() => {
    setSearchInput(search);
  }, [courseId, search]);
  const { data: sourceOptions } = useQuery({ queryKey: ["question-source-options", courseId], queryFn: () => api.questionSourceOptions(courseId as string), enabled: !!courseId });

  const { data: counts } = useQuery({
    queryKey: ["question-counts", courseId],
    queryFn: () => api.questionCounts(courseId as string),
    enabled: !!courseId,
  });
  const flatCounts = useMemo(() => (counts ? flattenCounts(counts.by_node) : {}), [counts]);
  const effectiveNodeIds = useMemo(
    () => effectiveNodeFilterIds(config?.nodes ?? [], selectedNodes),
    [config?.nodes, selectedNodes]
  );
  const facetCounts = useQuestionFilterCounts(
    courseId, config?.nodes ?? [], selectedNodes, typeKeys, difficulties
  );
  const sourceFacetQuery = useQuery({
    queryKey: ["question-source-facet-counts", courseId, effectiveNodeIds, typeKeys, difficulties, selectedTag],
    queryFn: () => api.questionSourceCounts(courseId as string, {
      node_ids: effectiveNodeIds, type: typeKeys, difficulties, tag: selectedTag || undefined,
    }),
    enabled: !!courseId,
  });

  const { data: results, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["questions", courseId, effectiveNodeIds, typeKeys, difficulties, selectedTag, institutionYears, search, sort, page],
    queryFn: () => api.listQuestions(courseId as string, {
      node_id: effectiveNodeIds.length ? effectiveNodeIds : undefined,
      type: typeKeys.length ? typeKeys : undefined,
      difficulty: difficulties.length ? difficulties : undefined,
      tag: selectedTag || undefined,
      source_filters: Object.entries(institutionYears).map(([institution, years]) => ({ institution, years })),
      q: search.trim().replace(/\s+/g, " ") || undefined,
      sort,
      page,
      page_size: PAGE_SIZE,
    }),
    // Keep the previous page on screen while the next one loads, so changing a
    // filter or page doesn't collapse the list and lose the scroll position.
    placeholderData: (previous) => previous,
    enabled: !!courseId,
  });

  function handleReset() {
    setSearchInput("");
    updateState({ selectedNodes: new Set(), typeKeys: [], difficulties: [], selectedTag: "", institutionYears: {}, search: "", page: 1 });
  }

  if (!courseId) {
    return <p className="text-sm text-muted-foreground">Select a course to browse its question bank.</p>;
  }

  const totalPages = results ? Math.max(1, Math.ceil(results.total / PAGE_SIZE)) : 1;
  const hasFilters = selectedNodes.size > 0 || typeKeys.length > 0 || difficulties.length > 0 || !!selectedTag
    || Object.keys(institutionYears).length > 0 || !!search.trim();

  return (
    <>
      <PageHeader
        eyebrow="Browse"
        title="Question Bank"
        description="Search, filter and inspect every question in the active course."
        actions={
          <FilterMenu
            nodes={config?.nodes ?? []}
            counts={flatCounts}
            selectedNodes={selectedNodes}
            onSelectedNodesChange={(next) => {
              updateState({ page: 1, selectedNodes: next });
            }}
            onReset={handleReset}
            questionTypes={config?.question_types ?? []}
            typeCounts={facetCounts.typeCounts}
            typeKeys={typeKeys}
            onTypeKeysChange={(keys) => {
              updateState({ page: 1, typeKeys: keys });
            }}
            difficultyLevels={config?.difficulty_levels ?? []}
            tags={config?.tags ?? []}
            selectedTag={selectedTag}
            onSelectedTagChange={(tag) => updateState({ page: 1, selectedTag: tag })}
            difficultyCounts={facetCounts.difficultyCounts}
            difficulties={difficulties}
            institutions={sourceOptions?.institutions}
            institutionCounts={sourceFacetQuery.data}
            institutionYears={institutionYears}
            onInstitutionYearsChange={(values) => updateState({ page: 1, institutionYears: values })}
            onDifficultiesChange={(levels) => {
              updateState({ page: 1, difficulties: levels });
            }}
          />
        }
      />

      <div className="min-w-0 space-y-3">
        <div data-tour="browse-search">
        <Panel className="p-4">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_190px]">
            <SearchInput
              id="browse-search-input"
              placeholder="Search question text, code or source number"
              aria-label="Search questions"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <Select value={sort} onValueChange={(value) => updateState({ sort: value, page: 1 })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {sortOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <Meta>{isLoading ? "Loading…" : `${results?.total ?? 0} matching questions`}</Meta>
            <Meta>
              Page {page} of {totalPages}
            </Meta>
          </div>
        </Panel>
        </div>

        <div key={isLoading ? "loading" : "ready"} className="answer-reveal mt-3 space-y-2" data-tour="browse-results">
          {isLoading && (
            <div role="status" aria-label="Loading questions" className="space-y-2">
              <span className="sr-only">Consulting the ledger…</span>
              <QuestionCardSkeleton />
              <QuestionCardSkeleton />
              <QuestionCardSkeleton />
            </div>
          )}
          {isError && (
            <Panel className="grid min-h-48 place-items-center gap-3 p-8 text-center">
              <div role="alert" className="contents">
              <p className="font-display text-lg font-semibold">Couldn't load questions</p>
              <p className="text-sm text-muted-foreground">
                {error instanceof Error ? error.message : "The question bank didn't load. Retry to load the questions again."}
              </p>
              <Button variant="outline" onClick={() => void refetch()}>Retry</Button>
              </div>
            </Panel>
          )}
          {!isLoading && !isError && results?.items.map((item) => (
            <Link
              key={item.question_id}
              to={`/questions/${item.question_id}`}
              className="panel block p-4 transition hover:-translate-y-px hover:bg-surface"
            >
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Meta><span className="font-mono">{item.question_id}</span></Meta>
                <span className="text-border">/</span>
                <Meta>{formatQuestionType(item.type_key)}</Meta>
                {item.difficulty != null && (
                  <>
                    <span className="text-border">/</span>
                    <Meta>Difficulty {item.difficulty}</Meta>
                  </>
                )}
                {item.marks != null && (
                  <>
                    <span className="text-border">/</span>
                    <Meta>{item.marks} marks</Meta>
                  </>
                )}
                {item.source?.name && (
                  <span className="ml-auto font-mono text-[10px] text-muted-foreground">
                    {item.source.name}
                  </span>
                )}
              </div>
              <p className="text-[15px] leading-relaxed"><MathText text={item.snippet} /></p>
              {selectedNodes.size > 0 && (
                <p className="mt-2 text-xs text-accent-foreground">
                  {selectedNodes.size} {selectedNodes.size === 1 ? "topic" : "topics"} selected →
                </p>
              )}
            </Link>
          ))}
        </div>

        {results && results.items.length === 0 && !isLoading && !isError && (
          <Panel className="p-10 text-center text-sm text-muted-foreground">
            {hasFilters ? (
              <div className="space-y-3">
                <p>No questions match these filters. Clear them, or try a broader search term.</p>
                <Button variant="outline" size="sm" onClick={handleReset}>Clear filters and search</Button>
              </div>
            ) : (
              <p>No questions in this course yet. Import a file or add one in Course Settings.</p>
            )}
          </Panel>
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          onPrev={() => updateState({ page: Math.max(1, page - 1) })}
          onNext={() => updateState({ page: Math.min(totalPages, page + 1) })}
        />
      </div>
    </>
  );
}
