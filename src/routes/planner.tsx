import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, CalendarClock, Lightbulb, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  CopyButton,
  Disclaimer,
  EmptyState,
  ErrorState,
  GeneratingState,
  PageHeader,
  Panel,
  RecentList,
  SourceBadge,
} from "@/components/blueflow";
import { Choice } from "@/components/choice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { advisePlan } from "@/lib/ai.functions";
import { formatClock, formatDay, formatShortDate, localToday } from "@/lib/dates";
import { assemblePlan, type PlanAdvice } from "@/lib/planner";
import { saveActivity, setApp, useApp } from "@/lib/store";
import {
  PLAN_MODES,
  PRIORITIES,
  unwrapAi,
  type ActivityOf,
  type Plan,
  type PlanMode,
  type PlanTask,
  type Priority,
  type Source,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const DESCRIPTION =
  "Enter tasks, deadlines and priorities and get a prioritised daily or weekly schedule with time-management advice.";

export const Route = createFileRoute("/planner")({
  head: () => ({
    meta: [
      { title: "AI Task Planner | Blueflow AI" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "AI Task Planner | Blueflow AI" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PlannerPage,
});

type PlanWork = ActivityOf<"plan">;

const PRIORITY_STYLE: Record<Priority, { chip: string; dot: string }> = {
  High: { chip: "bg-destructive-soft text-destructive", dot: "bg-destructive" },
  Medium: { chip: "bg-warning-soft text-warning", dot: "bg-warning" },
  Low: { chip: "bg-success-soft text-success", dot: "bg-success" },
};

function PriorityChip({ priority }: { priority: Priority }) {
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", PRIORITY_STYLE[priority].chip)}>
      {priority}
    </span>
  );
}

function asText(plan: Plan): string {
  const days = [...new Set(plan.blocks.map((b) => b.date))];
  return [
    ...days.flatMap((day) => [
      formatDay(day).toUpperCase(),
      ...plan.blocks
        .filter((b) => b.date === day)
        .map((b) => `${formatClock(b.start)}-${formatClock(b.end)}  ${b.title} (${b.priority})`),
      "",
    ]),
    ...(plan.unscheduled.length ? ["NOT SCHEDULED", ...plan.unscheduled.map((u) => `- ${u}`), ""] : []),
    "SUGGESTIONS",
    ...plan.tips.map((t) => `- ${t}`),
  ].join("\n");
}

function PlannerPage() {
  const { prefs, plannerTasks: tasks, activity } = useApp();
  const advise = useServerFn(advisePlan);
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [hours, setHours] = useState("1");
  const [current, setCurrent] = useState<PlanWork | null>(null);
  const [now] = useState(() => Date.now());
  const mode = prefs.planMode;

  const setTasks = (next: PlanTask[]) => setApp((prev) => ({ ...prev, plannerTasks: next }));
  const setMode = (next: PlanMode) =>
    setApp((prev) => ({ ...prev, prefs: { ...prev.prefs, planMode: next } }));

  const addTask = () => {
    const name = title.trim();
    const amount = Number(hours);
    if (!name) return;
    if (!Number.isFinite(amount) || amount < 0.25 || amount > 40) {
      toast.error("Enter the time needed as a number of hours between 0.25 and 40.");
      return;
    }
    if (tasks.length >= 30) {
      toast.error("A plan can hold up to 30 tasks. Remove one before adding another.");
      return;
    }
    setTasks([...tasks, { id: crypto.randomUUID(), title: name, deadline, priority, hours: amount }]);
    setTitle("");
    setDeadline("");
    setHours("1");
  };

  const commit = (used: PlanTask[], usedMode: PlanMode, advice: PlanAdvice | null, source: Source) => {
    const today = localToday();
    const entry: PlanWork = {
      type: "plan",
      id: crypto.randomUUID(),
      title: `${usedMode === "daily" ? "Daily" : "Weekly"} plan · ${used.length} task${used.length === 1 ? "" : "s"}`,
      at: new Date().toISOString(),
      source,
      input: { tasks: used, mode: usedMode },
      output: assemblePlan(used, usedMode, today, advice),
    };
    setCurrent(entry);
    saveActivity(entry);
  };

  const generate = useMutation({
    mutationFn: async () => {
      const used = tasks;
      const usedMode = mode;
      const advice = await unwrapAi(
        advise({ data: { tasks: used, mode: usedMode, today: localToday() } }),
      );
      return { used, usedMode, advice };
    },
    onSuccess: ({ used, usedMode, advice }) => commit(used, usedMode, advice, "ai"),
  });

  const edit = (patch: Partial<Plan>) => {
    if (!current) return;
    const entry = { ...current, output: { ...current.output, ...patch } };
    setCurrent(entry);
    saveActivity(entry);
  };

  const plan = current?.output;
  const days = plan ? [...new Set(plan.blocks.map((b) => b.date))] : [];
  const recent = activity.filter((a): a is PlanWork => a.type === "plan");
  const totalHours = tasks.reduce((sum, t) => sum + t.hours, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={CalendarClock}
        title="AI Task Planner"
        description="List what is on your plate. Blueflow puts it in order and fits it into your working hours."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="space-y-6">
          <Panel>
            <h2 className="text-base font-semibold">Add a task</h2>
            <form
              className="mt-4 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                addTask();
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="task-title">Task</Label>
                <Input
                  id="task-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={200}
                  placeholder="Prepare Q1 budget review slides"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="task-deadline">Deadline</Label>
                  <Input
                    id="task-deadline"
                    type="date"
                    value={deadline}
                    onChange={(event) => setDeadline(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="task-priority">Priority</Label>
                  <Select
                    value={priority}
                    onValueChange={(value) => {
                      const match = PRIORITIES.find((p) => p === value);
                      if (match) setPriority(match);
                    }}
                  >
                    <SelectTrigger id="task-priority">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PRIORITIES.map((p) => (
                        <SelectItem key={p} value={p}>
                          {p}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="task-hours">Hours needed</Label>
                  <Input
                    id="task-hours"
                    type="number"
                    inputMode="decimal"
                    min={0.25}
                    max={40}
                    step={0.25}
                    value={hours}
                    onChange={(event) => setHours(event.target.value)}
                  />
                </div>
              </div>
              <Button type="submit" variant="secondary" className="w-full" disabled={!title.trim()}>
                <Plus aria-hidden />
                Add task
              </Button>
            </form>
          </Panel>

          <Panel>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold">Your tasks</h2>
              {tasks.length > 0 ? (
                <span className="text-xs text-muted-foreground">
                  {tasks.length} task{tasks.length === 1 ? "" : "s"} · {totalHours} h
                </span>
              ) : null}
            </div>
            {tasks.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed bg-muted/40 px-4 py-6 text-center text-sm text-muted-foreground">
                No tasks yet. Add the first one above.
              </p>
            ) : (
              <ul className="mt-4 space-y-2">
                {tasks.map((task) => (
                  <li
                    key={task.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border bg-muted/30 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{task.title}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <PriorityChip priority={task.priority} />
                        <span>{task.hours} h</span>
                        <span>{task.deadline ? `Due ${formatShortDate(task.deadline)}` : "No deadline"}</span>
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${task.title}`}
                      onClick={() => setTasks(tasks.filter((t) => t.id !== task.id))}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-5 space-y-3 border-t pt-5">
              <p className="text-sm font-medium">Plan for</p>
              <Choice label="Plan for" options={PLAN_MODES} value={mode} onChange={setMode} />
              <Button
                size="lg"
                className="w-full"
                disabled={tasks.length === 0 || generate.isPending}
                onClick={() => generate.mutate()}
              >
                <Sparkles aria-hidden />
                {generate.isPending ? "Planning…" : `Generate ${mode} plan`}
              </Button>
            </div>
          </Panel>
        </div>

        <Panel>
          {generate.isPending ? (
            <GeneratingState label="Working out your schedule…" />
          ) : generate.isError ? (
            <ErrorState
              message={generate.error.message}
              onRetry={() => generate.mutate()}
              onTemplate={() => {
                generate.reset();
                commit(tasks, mode, null, "demo");
              }}
              templateLabel="Plan with simple rules instead"
            />
          ) : current && plan ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SourceBadge source={current.source} />
                <CopyButton getText={() => asText(plan)} label="Copy plan" />
              </div>

              {days.map((day) => (
                <div key={day}>
                  <h2 className="text-base font-semibold">{formatDay(day)}</h2>
                  <ol className="relative mt-3 space-y-3 border-l-2 border-turquoise/40 pl-5">
                    {plan.blocks
                      .filter((block) => block.date === day)
                      .map((block) => (
                        <li key={block.id} className="relative" data-at-risk={block.atRisk}>
                          <span
                            aria-hidden
                            className={cn(
                              "absolute -left-[27px] top-4 size-3 rounded-full ring-4 ring-card",
                              PRIORITY_STYLE[block.priority].dot,
                            )}
                          />
                          <div
                            className={cn(
                              "rounded-xl border p-3.5",
                              block.atRisk ? "border-destructive/40 bg-destructive-soft" : "bg-muted/30",
                            )}
                          >
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-display font-semibold text-primary">
                                {formatClock(block.start)} – {formatClock(block.end)}
                              </span>
                              <PriorityChip priority={block.priority} />
                              {block.atRisk ? (
                                <span className="inline-flex items-center gap-1 font-semibold text-destructive">
                                  <AlertTriangle className="size-3.5" aria-hidden />
                                  After deadline ({formatShortDate(block.deadline)})
                                </span>
                              ) : null}
                            </div>
                            <Input
                              aria-label={`Task at ${formatClock(block.start)} on ${formatDay(day)}`}
                              value={block.title}
                              onChange={(event) =>
                                edit({
                                  blocks: plan.blocks.map((b) =>
                                    b.id === block.id ? { ...b, title: event.target.value } : b,
                                  ),
                                })
                              }
                              className="mt-2 bg-card font-semibold"
                            />
                            {block.note ? (
                              <p className="mt-2 text-xs text-muted-foreground">{block.note}</p>
                            ) : null}
                          </div>
                        </li>
                      ))}
                  </ol>
                </div>
              ))}

              {plan.unscheduled.length > 0 ? (
                <div className="rounded-xl border border-warning/30 bg-warning-soft p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-warning">
                    <AlertTriangle className="size-4" aria-hidden />
                    Does not fit in this {plan.mode === "daily" ? "day" : "week"}
                  </p>
                  <ul className="mt-2 list-inside list-disc text-sm text-foreground">
                    {plan.unscheduled.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div>
                <Label htmlFor="tips" className="flex items-center gap-2 font-display text-base font-semibold">
                  <Lightbulb className="size-4 text-turquoise" aria-hidden />
                  Time-management suggestions
                </Label>
                <Textarea
                  id="tips"
                  value={plan.tips.join("\n")}
                  onChange={(event) => edit({ tips: event.target.value.split("\n") })}
                  rows={Math.max(5, plan.tips.length + 3)}
                  className="mt-3 leading-relaxed"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  One suggestion per line. Task names and suggestions can be edited.
                </p>
              </div>
            </div>
          ) : (
            <EmptyState icon={CalendarClock} title="Your schedule will appear here">
              Add your tasks with a deadline, a priority and the hours they need, then generate a
              daily or weekly plan. Working hours are 09:00 to 17:00 with a lunch break.
            </EmptyState>
          )}
        </Panel>
      </div>

      <Disclaimer />

      <RecentList
        items={recent}
        activeId={current?.id ?? null}
        onOpen={(item) => {
          generate.reset();
          setCurrent(item);
        }}
        emptyText="Plans you generate are kept here so you can come back to them."
        now={now}
      />
    </div>
  );
}
