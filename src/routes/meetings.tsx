import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlarmClock, CheckCircle2, NotebookPen, Plus, Sparkles, Trash2, UserRound } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { summariseMeeting } from "@/lib/ai.functions";
import { localToday } from "@/lib/dates";
import { extractMeeting, SAMPLE_NOTES } from "@/lib/meeting-parse";
import { saveActivity, useApp } from "@/lib/store";
import {
  unwrapAi,
  type ActionItem,
  type ActivityOf,
  type MeetingSummary,
  type Source,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const DESCRIPTION =
  "Paste meeting notes and get a structured summary with decisions, action items, owners and deadlines.";

export const Route = createFileRoute("/meetings")({
  head: () => ({
    meta: [
      { title: "Meeting Notes Summarizer | Blueflow AI" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Meeting Notes Summarizer | Blueflow AI" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MeetingsPage,
});

type MeetingWork = ActivityOf<"meeting">;

function titleOf(notes: string): string {
  const first = notes.split("\n").find((line) => line.trim().length > 0)?.trim() ?? "Meeting";
  return first.length > 60 ? `${first.slice(0, 57)}…` : first;
}

function asText(output: MeetingSummary): string {
  return [
    "SUMMARY",
    output.summary,
    "",
    "KEY DECISIONS",
    ...(output.decisions.length ? output.decisions.map((d) => `- ${d}`) : ["- None recorded"]),
    "",
    "ACTION ITEMS",
    ...(output.actionItems.length
      ? output.actionItems.map(
          (a) => `- ${a.urgent ? "[URGENT] " : ""}${a.task} | Owner: ${a.owner} | Deadline: ${a.deadline}`,
        )
      : ["- None recorded"]),
  ].join("\n");
}

function MeetingsPage() {
  const { activity } = useApp();
  const summarise = useServerFn(summariseMeeting);
  const [notes, setNotes] = useState("");
  const [current, setCurrent] = useState<MeetingWork | null>(null);
  const [now] = useState(() => Date.now());
  const trimmed = notes.trim();

  const commit = (used: string, output: MeetingSummary, source: Source) => {
    const entry: MeetingWork = {
      type: "meeting",
      id: crypto.randomUUID(),
      title: titleOf(used),
      at: new Date().toISOString(),
      source,
      input: { notes: used },
      output,
    };
    setCurrent(entry);
    saveActivity(entry);
  };

  const generate = useMutation({
    mutationFn: async () => {
      const used = trimmed;
      const output = await unwrapAi(summarise({ data: { notes: used, today: localToday() } }));
      return { used, output };
    },
    onSuccess: ({ used, output }) => commit(used, output, "ai"),
  });

  const edit = (patch: Partial<MeetingSummary>) => {
    if (!current) return;
    const entry = { ...current, output: { ...current.output, ...patch } };
    setCurrent(entry);
    saveActivity(entry);
  };
  const editItem = (index: number, patch: Partial<ActionItem>) => {
    if (!current) return;
    edit({
      actionItems: current.output.actionItems.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    });
  };

  const output = current?.output;
  const owners = output
    ? [...new Set(output.actionItems.map((a) => a.owner.trim()).filter(Boolean))].map((owner) => ({
        owner,
        count: output.actionItems.filter((a) => a.owner.trim() === owner).length,
      }))
    : [];
  const urgentCount = output ? output.actionItems.filter((a) => a.urgent).length : 0;
  const recent = activity.filter((a): a is MeetingWork => a.type === "meeting");

  return (
    <div className="space-y-6">
      <PageHeader
        icon={NotebookPen}
        title="Meeting Notes Summarizer"
        description="Paste the raw notes. Get what was decided, who does what, and by when."
      />

      <Panel>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (trimmed) generate.mutate();
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="notes">Meeting notes</Label>
            <Button type="button" variant="ghost" size="sm" onClick={() => setNotes(SAMPLE_NOTES)}>
              Load sample notes
            </Button>
          </div>
          <Textarea
            id="notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            maxLength={20000}
            rows={9}
            placeholder="Paste your notes or transcript here…"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              {trimmed ? `${trimmed.split(/\s+/).length} words` : "Remove confidential details before pasting."}
            </p>
            <Button type="submit" size="lg" disabled={!trimmed || generate.isPending}>
              <Sparkles aria-hidden />
              {generate.isPending ? "Summarising…" : "Summarise notes"}
            </Button>
          </div>
        </form>
      </Panel>

      {generate.isPending ? (
        <Panel>
          <GeneratingState label="Reading your notes…" />
        </Panel>
      ) : generate.isError ? (
        <ErrorState
          message={generate.error.message}
          onRetry={() => generate.mutate()}
          onTemplate={() => {
            generate.reset();
            commit(trimmed, extractMeeting(trimmed), "demo");
          }}
          templateLabel="Extract with simple rules instead"
        />
      ) : current && output ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <SourceBadge source={current.source} />
              {urgentCount > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive-soft px-2.5 py-1 text-xs font-semibold text-destructive">
                  <AlarmClock className="size-3.5" aria-hidden />
                  {urgentCount} urgent
                </span>
              ) : null}
            </div>
            <CopyButton getText={() => asText(output)} label="Copy summary" />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel>
              <Label htmlFor="summary" className="font-display text-base font-semibold">
                Summary
              </Label>
              <Textarea
                id="summary"
                value={output.summary}
                onChange={(event) => edit({ summary: event.target.value })}
                rows={8}
                className="mt-3 leading-relaxed"
              />
            </Panel>

            <Panel>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold">Key decisions</h2>
                <Button variant="ghost" size="sm" onClick={() => edit({ decisions: [...output.decisions, ""] })}>
                  <Plus aria-hidden />
                  Add
                </Button>
              </div>
              {output.decisions.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">No decisions were found in these notes.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {output.decisions.map((decision, index) => (
                    <li key={index} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
                      <CheckCircle2 className="size-4 text-success" aria-hidden />
                      <Input
                        aria-label={`Decision ${index + 1}`}
                        value={decision}
                        onChange={(event) =>
                          edit({
                            decisions: output.decisions.map((d, i) => (i === index ? event.target.value : d)),
                          })
                        }
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove decision ${index + 1}`}
                        onClick={() => edit({ decisions: output.decisions.filter((_, i) => i !== index) })}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <Panel>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold">Action items</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  edit({
                    actionItems: [
                      ...output.actionItems,
                      { task: "", owner: "Unassigned", deadline: "No date given", urgent: false },
                    ],
                  })
                }
              >
                <Plus aria-hidden />
                Add
              </Button>
            </div>
            {owners.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2" aria-label="People responsible">
                {owners.map(({ owner, count }) => (
                  <span
                    key={owner}
                    className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground"
                  >
                    <UserRound className="size-3.5" aria-hidden />
                    {owner} · {count}
                  </span>
                ))}
              </div>
            ) : null}
            {output.actionItems.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No action items were found in these notes.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {output.actionItems.map((item, index) => (
                  <li
                    key={index}
                    data-urgent={item.urgent}
                    className={cn(
                      "rounded-xl border p-3.5 sm:p-4",
                      item.urgent ? "border-destructive/40 bg-destructive-soft" : "bg-muted/30",
                    )}
                  >
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                      <Input
                        aria-label={`Task ${index + 1}`}
                        value={item.task}
                        onChange={(event) => editItem(index, { task: event.target.value })}
                        className="bg-card font-medium"
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove task ${index + 1}`}
                        onClick={() =>
                          edit({ actionItems: output.actionItems.filter((_, i) => i !== index) })
                        }
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                      <div className="space-y-1">
                        <Label htmlFor={`owner-${index}`} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <UserRound className="size-3.5 text-primary" aria-hidden />
                          Responsible
                        </Label>
                        <Input
                          id={`owner-${index}`}
                          value={item.owner}
                          onChange={(event) => editItem(index, { owner: event.target.value })}
                          className="bg-card font-semibold text-primary"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`deadline-${index}`} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <AlarmClock
                            className={cn("size-3.5", item.urgent ? "text-destructive" : "text-primary")}
                            aria-hidden
                          />
                          Deadline
                        </Label>
                        <Input
                          id={`deadline-${index}`}
                          value={item.deadline}
                          onChange={(event) => editItem(index, { deadline: event.target.value })}
                          className={cn("bg-card", item.urgent && "border-destructive/50 font-semibold text-destructive")}
                        />
                      </div>
                      <div className="flex h-9 items-center gap-2">
                        <Switch
                          id={`urgent-${index}`}
                          checked={item.urgent}
                          onCheckedChange={(checked) => editItem(index, { urgent: checked })}
                        />
                        <Label
                          htmlFor={`urgent-${index}`}
                          className={cn("text-sm", item.urgent ? "font-semibold text-destructive" : "text-muted-foreground")}
                        >
                          Urgent
                        </Label>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      ) : (
        <Panel>
          <EmptyState icon={NotebookPen} title="Your summary will appear here">
            Paste notes above, or load the sample notes to see how it works, then select Summarise
            notes.
          </EmptyState>
        </Panel>
      )}

      <Disclaimer />

      <RecentList
        items={recent}
        activeId={current?.id ?? null}
        onOpen={(item) => {
          generate.reset();
          setCurrent(item);
          setNotes(item.input.notes);
        }}
        emptyText="Summaries you create are kept here so you can come back to them."
        now={now}
      />
    </div>
  );
}
