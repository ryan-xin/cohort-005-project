import { CheckCircle2, Circle, PlayCircle } from "lucide-react";

const STEPS = [
  { label: "Watch the lesson", state: "done" },
  { label: "Take notes alongside the video", state: "done" },
  { label: "Pass the lesson quiz", state: "current" },
  { label: "Move on to the next module", state: "todo" },
] as const;

type StepState = (typeof STEPS)[number]["state"];

const ICON = {
  done: <CheckCircle2 className="size-4 shrink-0 text-primary" />,
  current: <PlayCircle className="size-4 shrink-0 text-foreground" />,
  todo: <Circle className="size-4 shrink-0 text-muted-foreground/50" />,
} satisfies Record<StepState, React.ReactNode>;

const LABEL_CLASS = {
  done: "text-muted-foreground line-through",
  current: "font-medium",
  todo: "text-muted-foreground",
} satisfies Record<StepState, string>;

function Step({ step }: { step: (typeof STEPS)[number] }) {
  return (
    <li className="flex items-center gap-3 text-sm">
      {ICON[step.state]}
      <span className={LABEL_CLASS[step.state]}>{step.label}</span>
    </li>
  );
}

/**
 * A static picture of how a lesson works on Cadence, for the landing hero.
 * It is an illustration of the flow, not anyone's real progress.
 */
export function LandingProgressPreview() {
  return (
    <div className="relative" aria-hidden="true">
      <div className="absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-transparent blur-2xl" />
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Module 2 · Lesson 4
          </p>
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
            In progress
          </span>
        </div>
        <p className="mt-3 text-lg font-semibold leading-snug">
          Building your first API route
        </p>
        <div className="mt-5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Course progress</span>
            <span>62%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full w-[62%] rounded-full bg-primary" />
          </div>
        </div>
        <ul className="mt-6 space-y-3">
          {STEPS.map((step) => (
            <Step key={step.label} step={step} />
          ))}
        </ul>
      </div>
    </div>
  );
}
