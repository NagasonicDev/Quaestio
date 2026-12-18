import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Check, Eye, Lightbulb, Timer, FileText } from "lucide-react";
import type { Confidence, ContentBlock, Question, SelfRating } from "../api/types.ts";
import { BlockList, MarkingGuideTable, QuestionPartReveal, QuestionReader } from "./QuestionReader.tsx";
import { flattenQuestionParts } from "../lib/questionParts.ts";
import { Meta, Panel } from "./system.tsx";
import { Button } from "./ui/button.tsx";
import { QuestionAnswerInput } from "./QuestionAnswerInput.tsx";
import { ConfidencePicker, SelfAssessment } from "./SelfAssessment.tsx";
import { formatQuestionType } from "../lib/questionTypes.ts";
import { StimulusSideMenu } from "./StimulusSideMenu.tsx";
import { ratingFromSelfMark } from "../lib/reviewSchedule.ts";
import { Textarea } from "./ui/textarea.tsx";
import { Input } from "./ui/input.tsx";
import type { StimulusWithContent } from "../api/types.ts";

/**
 * The guided flow, in the order retrieval practice says it should happen in:
 * see the question, commit to an answer, then look. Each stage is a separate
 * step so a student cannot read the marking guide before they have tried, and
 * so the app can record honestly which of those steps actually happened.
 */
export type PracticeStage = "prompt" | "attempted" | "feedback" | "assessed";

export interface PracticeDraft {
  response_text: string;
  response_image: string;
  selected_choice: string | null;
  confidence: Confidence | null;
  self_mark: number | null;
  hints_revealed: number;
  elapsed_sec: number | null;
}

export interface PracticeFlowCallbacks {
  onConfirmAttempt: (draft: PracticeDraft) => void | Promise<void>;
  onReveal: (draft: PracticeDraft) => void | Promise<void>;
  onRate: (rating: SelfRating, draft: PracticeDraft) => void | Promise<void>;
}

function useElapsedSeconds(enabled: boolean, running: boolean): number | null {
  const [seconds, setSeconds] = useState<number | null>(null);
  const startedAt = useRef<number | null>(null);
  useEffect(() => {
    if (!enabled) {
      setSeconds(null);
      startedAt.current = null;
      return;
    }
    if (!running) return;
    startedAt.current = Date.now();
    setSeconds(0);
    const handle = window.setInterval(() => {
      if (startedAt.current == null) return;
      setSeconds(Math.floor((Date.now() - startedAt.current) / 1000));
    }, 1000);
    return () => window.clearInterval(handle);
  }, [enabled, running]);
  return seconds;
}

function formatElapsed(seconds: number | null): string | null {
  if (seconds == null) return null;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s.toString().padStart(2, "0")}s` : `${s}s`;
}

/**
 * Hints are authored content when the question has them and a deliberately
 * answer-free nudge when it does not. Either way they are kept apart from the
 * answer and the worked solution, and they are handed over one at a time so
 * asking for help stays the student's decision.
 */
function buildHintSteps(question: Question): ContentBlock[][] {
  const authored = question.hint ?? [];
  const partHints = (parts: Question[], path = ""): ContentBlock[][] => parts.flatMap((part) => {
    const label = [path, part.part_label].filter(Boolean).join(" ");
    const labelBlock: ContentBlock = {
      block_id: `hint-part-${part.question_id}`,
      slot: "hint",
      position: 0,
      block_type: "text",
      content: { text: `For part ${label}:` },
    };
    return [
      ...(part.hint ?? []).map((block) => [labelBlock, block]),
      ...partHints(part.parts, label),
    ];
  });
  const authoredSteps = [
    ...authored.map((block) => [block]),
    ...partHints(question.parts),
  ];
  if (authoredSteps.length) return authoredSteps;
  const steps: ContentBlock[][] = [];
  if (question.marks != null && question.marks > 1) {
    steps.push([
      {
        block_id: "hint-marks",
        slot: "hint",
        position: 0,
        block_type: "text",
        content: {
          text: `This is worth ${question.marks} marks, so a complete answer usually needs several distinct points rather than one line.`,
        },
      },
    ]);
  }
  steps.push([
    {
      block_id: "hint-stem",
      slot: "hint",
      position: 0,
      block_type: "text",
      content: {
        text: `Re-read the command in the question. Every word that tells you what to *do* — calculate, explain, compare, draw, discuss — is part of the answer, and so is any condition or unit given with the data.`,
      },
    },
  ]);
  steps.push([
    {
      block_id: "hint-check",
      slot: "hint",
      position: 0,
      block_type: "text",
      content: {
        text: "Before you reveal anything, check your answer actually answers what was asked, and that you have shown the working rather than only the final result.",
      },
    },
  ]);
  return steps;
}

function RevealSection({
  n,
  title,
  note,
  open,
  onOpen,
  children,
}: {
  n: string;
  title: string;
  note?: string;
  open: boolean;
  onOpen: () => void;
  children: ReactNode;
}) {
  return (
    <section className="border-t border-border px-5 py-4 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-baseline gap-2">
          <span className="font-mono text-[11px] text-accent-foreground">{n}</span>
          <h3 className="font-display font-semibold">{title}</h3>
          {note && <span className="text-xs text-muted-foreground">{note}</span>}
        </div>
        {!open && (
          <Button variant="outline" size="sm" onClick={onOpen}>
            <Eye />
            Show
          </Button>
        )}
      </div>
      {open && (
        <div className="mt-3 text-sm leading-6 text-muted-foreground">{children}</div>
      )}
    </section>
  );
}

export function PracticeFlow({
  question,
  notebookAttemptId,
  stage,
  captureResponse,
  timerEnabled,
  nextLabel,
  nextDisabled,
  onNext,
  footerNote,
  stimuli = [],
  callbacks,
}: {
  question: Question;
  notebookAttemptId?: string;
  stage: PracticeStage;
  /** False when the student has turned response capture off in settings. */
  captureResponse: boolean;
  timerEnabled: boolean;
  nextLabel?: string;
  nextDisabled?: boolean;
  onNext?: () => void;
  footerNote?: string;
  stimuli?: StimulusWithContent[];
  callbacks: PracticeFlowCallbacks;
}) {
  const [response, setResponse] = useState("");
  const [responseImage, setResponseImage] = useState("");
  const [hintsShown, setHintsShown] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [selfMark, setSelfMark] = useState<string>("");
  const [partAnswers, setPartAnswers] = useState<Record<string, string>>({});
  const [partSubmitted, setPartSubmitted] = useState<ReadonlySet<string>>(new Set());
  const [partMarks, setPartMarks] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState({ guide: false, answer: false, solution: false });
  const [openStimulus, setOpenStimulus] = useState<StimulusWithContent | null>(null);
  const [busy, setBusy] = useState(false);

  const questionId = question.question_id;
  useEffect(() => {
    setResponse("");
    setResponseImage("");
    setHintsShown(0);
    setSelectedChoice(null);
    setConfidence(null);
    setSelfMark("");
    setPartAnswers({});
    setPartSubmitted(new Set());
    setPartMarks({});
    setRevealed({ guide: false, answer: false, solution: false });
    setOpenStimulus(null);
  }, [questionId]);

  const elapsed = useElapsedSeconds(timerEnabled, stage !== "assessed");
  const hints = useMemo(() => buildHintSteps(question), [question]);
  const isMcq = question.type_key === "multiple_choice";
  const hasParts = question.parts.length > 0;
  const correctChoice = useMemo(() => {
    const index = question.mcq_options?.findIndex((option) => option.is_correct) ?? -1;
    if (index >= 0) return String.fromCharCode(65 + index);
    return question.answer
      .map((b) => String(b.content.text ?? "").trim().match(/\b([A-D])\b/i)?.[1]?.toUpperCase())
      .find(Boolean) ?? null;
  }, [question]);
  const graded = isMcq && correctChoice != null;
  const objectiveCorrect = graded ? selectedChoice === correctChoice : null;
  const elapsedLabel = formatElapsed(elapsed);

  const draft = (): PracticeDraft => ({
    response_text: response.trim(),
    response_image: responseImage,
    selected_choice: selectedChoice,
    confidence,
    self_mark: selfMark === "" ? null : Number(selfMark),
    hints_revealed: hintsShown,
    elapsed_sec: timerEnabled ? elapsed : null,
  });

  const run = async (action: () => void | Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };

  const showHint = () => {
    if (hintsShown >= hints.length) return;
    setHintsShown((n) => n + 1);
  };

  const canAttempt = !isMcq || selectedChoice != null;

  return (
    <>
    <Panel className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <Meta>{formatQuestionType(question.type_key)}</Meta>
          {question.difficulty != null && <Meta>Difficulty {question.difficulty}</Meta>}
          {question.marks != null && <Meta>{question.marks} marks</Meta>}
        </div>
        {stimuli.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {stimuli.map((stimulus, index) => (
              <Button
                key={stimulus.stimulus_id}
                variant="outline"
                size="sm"
                onClick={() => setOpenStimulus(stimulus)}
              >
                <FileText />
                {stimuli.length === 1
                  ? "View stimulus"
                  : stimulus.title?.trim() || `Stimulus ${index + 1}`}
              </Button>
            ))}
          </div>
        )}
      </div>

      <article className="question-paper p-5 sm:p-7">
        {question.source?.original_question_no && (
          <p className="mb-4 font-mono text-xs text-muted-foreground">
            Question {question.source.original_question_no}
          </p>
        )}
        <QuestionReader
          question={question}
          selectedChoice={selectedChoice}
          onSelectChoice={
            isMcq && stage === "prompt" ? setSelectedChoice : undefined
          }
          submitted={stage !== "prompt"}
        />
        {hasParts && stage === "prompt" && (
          <p className="mt-4 text-xs text-muted-foreground">
            This question has {question.parts.length} part
            {question.parts.length === 1 ? "" : "s"}. Answer each part in turn.
          </p>
        )}
      </article>

      {stage === "prompt" && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-4 sm:px-6">
          <p className="text-xs text-muted-foreground">
            {isMcq
              ? "Pick an answer, then confirm your attempt."
              : "Try the question first — the marking guide and answer stay hidden until you do."}
          </p>
          <Button
            disabled={!canAttempt || busy}
            disabledReason={!canAttempt ? "Choose an option to continue." : busy ? "Saving your attempt…" : undefined}
            loading={busy}
            onClick={() => run(async () => {
              await callbacks.onConfirmAttempt(draft());
            })}
          >
            <Check />
            {isMcq ? "Check my answer" : "I've attempted this"}
          </Button>
        </div>
      )}

      {stage === "attempted" && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-4 sm:px-6">
          <p className="text-sm">
            Attempt recorded.
            {isMcq && graded
              ? objectiveCorrect
                ? " The app marked that as correct."
                : " The app marked that as incorrect."
              : " No correctness has been recorded — nothing here has marked it for you."}
          </p>
          <Button
            disabled={busy}
            disabledReason={busy ? "Saving your attempt…" : undefined}
            loading={busy}
            onClick={() =>
              run(async () => {
                // The marking guide is offered on its own, before the answer.
                setRevealed({ guide: true, answer: false, solution: false });
                await callbacks.onReveal(draft());
              })
            }
          >
            <Eye />
            Show the marking guide
          </Button>
        </div>
      )}

      <div className="px-5 sm:px-6"><QuestionAnswerInput
        questionId={questionId}
        notebookAttemptId={notebookAttemptId}
        text={response}
        image={responseImage}
        onTextChange={setResponse}
        onImageChange={setResponseImage}
              disabled={stage !== "prompt"}
        captureResponse={captureResponse}
        notebookOnly={isMcq}
        placeholder="Write your answer here. It is kept on this device only, and you can turn saving off in settings."
      /></div>
       {/* Part answers/self-marks are working space: they guide the review but are not persisted with the attempt. */}
       {hasParts && (
         <div className="space-y-4 border-t border-border px-5 py-5 sm:px-6">
           {flattenQuestionParts(question.parts).map(({ part, label }) => {
             const submitted = partSubmitted.has(part.question_id);
             return (
               <div key={part.question_id} className="rounded-md border border-border bg-surface/40 p-3">
                 <p className="font-mono text-[11px] uppercase tracking-wide text-muted-foreground">Part {label}{part.marks != null ? ` [${part.marks} marks]` : ""}</p>
                 <label className="mt-2 block">
                   <span className="label mb-1.5 block">Your answer for part {label}</span>
                   <Textarea value={partAnswers[part.question_id] ?? ""} onChange={(e) => setPartAnswers((s) => ({ ...s, [part.question_id]: e.target.value }))} disabled={stage !== "prompt" || submitted} rows={4} placeholder="Write your answer for this part…" className="bg-background" aria-label={`Your answer for part ${label}`} />
                 </label>
                 {!submitted ? (
                   <Button className="mt-2" size="sm" onClick={() => setPartSubmitted((s) => { const n = new Set(s); n.add(part.question_id); return n; })} disabled={stage !== "prompt" || !(partAnswers[part.question_id] ?? "").trim()} disabledReason={!(partAnswers[part.question_id] ?? "").trim() ? "Write your answer for this part first." : undefined}>
                     Submit part
                   </Button>
                 ) : (
                   <div className="mt-3 space-y-3">
                     <div className="flex flex-wrap items-end gap-2">
                       <label className="block">
                         <span className="label mb-1.5 block">Your mark</span>
                         <Input type="number" min={0} max={part.marks ?? undefined} step={0.5} value={partMarks[part.question_id] ?? ""} onChange={(e) => setPartMarks((s) => ({ ...s, [part.question_id]: e.target.value }))} disabled={busy} className="w-24" aria-label={`Mark you think you got for part ${label}`} />
                       </label>
                       {part.marks != null && <span className="pb-2 text-sm text-muted-foreground">out of {part.marks}</span>}
                     </div>
                     {part.marking_criteria.length > 0 && (
                       <div>
                         <h4 className="font-display font-semibold">Marking guide</h4>
                         <div className="mt-1.5"><MarkingGuideTable blocks={part.marking_criteria} /></div>
                       </div>
                     )}
                     {part.answer.length > 0 && (
                       <div>
                         <h4 className="font-display font-semibold">Answer</h4>
                         <div className="mt-1.5"><BlockList blocks={part.answer} /></div>
                       </div>
                     )}
                     {part.solution.length > 0 && (
                       <div>
                         <h4 className="font-display font-semibold">Worked solution</h4>
                         <div className="mt-1.5"><BlockList blocks={part.solution} /></div>
                       </div>
                     )}
                   </div>
                 )}
               </div>
             );
           })}
         </div>
       )}

      {stage === "prompt" && (
        <div className="border-t border-border px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={showHint}
              disabled={hintsShown >= hints.length}
              disabledReason={hintsShown >= hints.length ? "All hints for this question are already shown." : undefined}
            >
              <Lightbulb />
              {hintsShown >= hints.length
                ? "No more hints"
                : hintsShown === 0
                  ? "Show a hint"
                  : `Another hint (${hintsShown}/${hints.length})`}
            </Button>
            {elapsedLabel && (
              <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                <Timer className="size-3.5" />
                {elapsedLabel}
              </span>
            )}
          </div>

          {hintsShown > 0 && (
            <div className="mt-3 space-y-2">
              {hints.slice(0, hintsShown).map((step, i) => (
                <div key={i} className="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
                  <Meta className="mb-1 block">Hint {i + 1}</Meta>
                  <BlockList blocks={step} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {stage !== "prompt" && (
        <div className="border-t border-border">

          {question.marking_criteria.length > 0 && (
            <RevealSection
              n="01"
              title="Marking guide"
              note="What each mark is for"
              open={revealed.guide}
              onOpen={() => {
                setRevealed((r) => ({ ...r, guide: true }));
                if (stage === "attempted") run(() => callbacks.onReveal(draft()));
              }}
            >
              <MarkingGuideTable blocks={question.marking_criteria} />
            </RevealSection>
          )}

          {question.answer.length > 0 && (
            <RevealSection
              n="02"
              title="Answer"
              open={revealed.answer}
              onOpen={() => setRevealed((r) => ({ ...r, answer: true }))}
            >
              <BlockList blocks={question.answer} />
              {isMcq && graded && selectedChoice === correctChoice && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Correct, marked by the app from the stored answer key.
                </p>
              )}
            </RevealSection>
          )}

          {question.solution.length > 0 && (
            <RevealSection
              n="03"
              title="Worked solution"
              open={revealed.solution}
              onOpen={() => setRevealed((r) => ({ ...r, solution: true }))}
            >
              <BlockList blocks={question.solution} />
            </RevealSection>
          )}

          {question.marking_criteria.length === 0 &&
            question.answer.length === 0 &&
            question.solution.length === 0 && (
              <p className="border-t border-border px-5 py-4 text-sm italic text-muted-foreground sm:px-6">
                No marking guide, answer, or solution is recorded for this question. You can still work through it and mark yourself against the syllabus.
              </p>
            )}

          {flattenQuestionParts(question.parts)
            .filter(
              ({ part }) =>
                part.marking_criteria.length > 0 ||
                part.answer.length > 0 ||
                part.solution.length > 0
            )
            .map(({ part, label }) => (
              <QuestionPartReveal key={part.question_id} label={label} marks={part.marks}>
                {part.marking_criteria.length > 0 && (
                  <div>
                    <h4 className="font-display font-semibold">Marking guide</h4>
                    <div className="mt-1.5">
                      <MarkingGuideTable blocks={part.marking_criteria} />
                    </div>
                  </div>
                )}
                {part.answer.length > 0 && (
                  <div>
                    <h4 className="font-display font-semibold">Answer</h4>
                    <div className="mt-1.5">
                      <BlockList blocks={part.answer} />
                    </div>
                  </div>
                )}
                {part.solution.length > 0 && (
                  <div>
                    <h4 className="font-display font-semibold">Worked solution</h4>
                    <div className="mt-1.5">
                      <BlockList blocks={part.solution} />
                    </div>
                  </div>
                )}
              </QuestionPartReveal>
            ))}

          {stage === "feedback" && (
            <div className="space-y-5 border-t border-border px-5 py-5 sm:px-6">
               <ConfidencePicker
                 value={confidence}
                 onChange={setConfidence}
                 note={
                   graded
                     ? "This is recorded separately from whether the answer was right."
                     : undefined
                 }
               />
               {isMcq && (
                 <SelfAssessment
                   value={null}
                   onChange={(rating) => run(() => callbacks.onRate(rating, draft()))}
                   disabled={busy}
                 />
               )}
               {!isMcq && (
                 <fieldset className="min-w-0 space-y-3">
                   <legend className="label mb-1">What mark do you think you got?</legend>
                   <p className="text-xs text-muted-foreground">
                     Compare your work with the guide above, then enter the mark you would award it.
                     This sets when the question comes back.
                   </p>
                   <div className="flex flex-wrap items-center gap-2">
                     <Input
                       type="number"
                       id={`self-mark-${questionId}`}
                       min={0}
                       max={question.marks ?? undefined}
                       step={0.5}
                       value={selfMark}
                       onChange={(event) => setSelfMark(event.target.value)}
                       disabled={busy}
                       className="w-28"
                       aria-label="The mark you think you got"
                     />
                     {question.marks != null && (
                       <span className="text-sm text-muted-foreground">out of {question.marks}</span>
                     )}
                     <Button
                       disabled={busy || selfMark.trim() === "" || !Number.isFinite(Number(selfMark)) || Number(selfMark) < 0 || (question.marks != null && Number(selfMark) > question.marks)}
                        disabledReason={busy ? "Saving your mark…" : selfMark.trim() === "" ? "Enter the mark you would award yourself." : !Number.isFinite(Number(selfMark)) || Number(selfMark) < 0 || (question.marks != null && Number(selfMark) > question.marks) ? `Enter a number from 0 to ${question.marks ?? "the marks available"}.` : undefined}
                        loading={busy}
                       onClick={() =>
                         run(async () => {
                           const rating = ratingFromSelfMark(
                             selfMark === "" ? null : Number(selfMark),
                             question.marks
                           );
                           await callbacks.onRate(rating, draft());
                         })
                       }
                     >
                       <Check />
                       Save mark
                     </Button>
                   </div>
                 </fieldset>
               )}
            </div>
          )}
        </div>
      )}

      {stage === "assessed" && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-4 sm:px-6">
          <p className="text-xs text-muted-foreground">
            {footerNote ?? "Saved. This question will come back based on what you chose."}
          </p>
          {onNext && (
            <Button onClick={onNext} disabled={nextDisabled || busy} loading={busy}>
              {nextLabel ?? "Next question"}
            </Button>
          )}
        </div>
      )}

      {stage !== "assessed" && onNext && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3 sm:px-6">
          <span className="text-xs text-muted-foreground">
            You can come back to this one later.
          </span>
          <Button variant="outline" size="sm" onClick={onNext} disabled={nextDisabled || busy}>
            {nextLabel ?? "Skip for now"}
          </Button>
        </div>
      )}
      <StimulusSideMenu
        open={openStimulus != null}
        onClose={() => setOpenStimulus(null)}
        stimulus={openStimulus}
      />
    </Panel>
    </>
  );
}
