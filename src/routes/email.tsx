import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Mail, RefreshCw, Sparkles } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { writeEmail } from "@/lib/ai.functions";
import { templateEmail } from "@/lib/email-template";
import { saveActivity, useApp } from "@/lib/store";
import {
  AUDIENCES,
  TONES,
  unwrapAi,
  type ActivityOf,
  type Audience,
  type EmailDraft,
  type EmailInput,
  type Source,
  type Tone,
} from "@/lib/types";

const DESCRIPTION =
  "Generate a personalised professional email from a few instructions, with tone and audience control.";

export const Route = createFileRoute("/email")({
  head: () => ({
    meta: [
      { title: "Smart Email Generator | Blueflow AI" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Smart Email Generator | Blueflow AI" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EmailPage,
});

type EmailWork = ActivityOf<"email">;

function EmailPage() {
  const { prefs, activity } = useApp();
  const write = useServerFn(writeEmail);
  const [instructions, setInstructions] = useState("");
  const [recipient, setRecipient] = useState("");
  const [toneChoice, setTone] = useState<Tone | null>(null);
  const [audienceChoice, setAudience] = useState<Audience | null>(null);
  const [current, setCurrent] = useState<EmailWork | null>(null);
  const [variant, setVariant] = useState(0);
  const [now] = useState(() => Date.now());

  const tone = toneChoice ?? prefs.defaultTone;
  const audience = audienceChoice ?? prefs.defaultAudience;
  const input: EmailInput = { instructions: instructions.trim(), recipient, tone, audience };
  const canGenerate = input.instructions.length > 0;

  const commit = (used: EmailInput, output: EmailDraft, source: Source, keepId: boolean) => {
    const entry: EmailWork = {
      type: "email",
      id: keepId && current ? current.id : crypto.randomUUID(),
      title: output.subject || "Untitled email",
      at: new Date().toISOString(),
      source,
      input: used,
      output,
    };
    setCurrent(entry);
    saveActivity(entry);
  };

  const generate = useMutation({
    mutationFn: async (again: boolean) => {
      const used = input;
      const output = await unwrapAi(
        write({
          data: {
            input: used,
            senderName: prefs.name,
            avoidSubject: again && current ? current.output.subject : "",
          },
        }),
      );
      return { used, output, again };
    },
    onSuccess: ({ used, output, again }) => commit(used, output, "ai", again),
  });

  const useTemplate = () => {
    generate.reset();
    commit(input, templateEmail(input, prefs.name, variant), "demo", false);
    setVariant((v) => v + 1);
  };

  const edit = (patch: Partial<EmailDraft>) => {
    if (!current) return;
    const output = { ...current.output, ...patch };
    const entry = { ...current, output, title: output.subject || "Untitled email" };
    setCurrent(entry);
    saveActivity(entry);
  };

  const open = (item: EmailWork) => {
    generate.reset();
    setCurrent(item);
    setInstructions(item.input.instructions);
    setRecipient(item.input.recipient);
    setTone(item.input.tone);
    setAudience(item.input.audience);
  };

  const recent = activity.filter((a): a is EmailWork => a.type === "email");

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Mail}
        title="Smart Email Generator"
        description="Say what the email needs to do. Blueflow writes it for the reader and tone you pick."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              if (canGenerate) generate.mutate(false);
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="instructions">What should the email say?</Label>
              <Textarea
                id="instructions"
                value={instructions}
                onChange={(event) => setInstructions(event.target.value)}
                maxLength={4000}
                rows={7}
                placeholder="Example: Tell Dana at Northwind the March delivery slips by one week because the supplier is late. Offer a 5% discount on the next order and ask for a call on Thursday."
              />
              <p className="text-xs text-muted-foreground">
                Include the names, dates and numbers that matter. Leave out anything confidential.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="recipient">Recipient name (optional)</Label>
              <Input
                id="recipient"
                value={recipient}
                onChange={(event) => setRecipient(event.target.value)}
                maxLength={120}
                placeholder="Dana Whitfield"
              />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Tone</p>
              <Choice label="Tone" options={TONES} value={tone} onChange={setTone} />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Audience</p>
              <Choice label="Audience" options={AUDIENCES} value={audience} onChange={setAudience} />
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={!canGenerate || generate.isPending}>
              <Sparkles aria-hidden />
              {generate.isPending ? "Writing…" : "Generate email"}
            </Button>
          </form>
        </Panel>

        <Panel className="flex flex-col">
          {generate.isPending ? (
            <GeneratingState label="Writing your email…" />
          ) : generate.isError ? (
            <ErrorState
              message={generate.error.message}
              onRetry={() => generate.mutate(false)}
              onTemplate={useTemplate}
              templateLabel="Use a template instead"
            />
          ) : current ? (
            <div className="flex flex-1 flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SourceBadge source={current.source} />
                <div className="flex flex-wrap gap-2">
                  <CopyButton
                    getText={() => `Subject: ${current.output.subject}\n\n${current.output.body}`}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!canGenerate}
                    onClick={() => generate.mutate(true)}
                  >
                    <RefreshCw aria-hidden />
                    Regenerate
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="subject">Subject line</Label>
                <Input
                  id="subject"
                  value={current.output.subject}
                  onChange={(event) => edit({ subject: event.target.value })}
                  className="font-semibold"
                />
              </div>
              <div className="flex flex-1 flex-col space-y-2">
                <Label htmlFor="body">Email</Label>
                <Textarea
                  id="body"
                  value={current.output.body}
                  onChange={(event) => edit({ body: event.target.value })}
                  className="min-h-80 flex-1 leading-relaxed"
                />
                <p className="text-xs text-muted-foreground">
                  You can edit the subject and the email directly. Changes are saved as you type.
                </p>
              </div>
            </div>
          ) : (
            <EmptyState icon={Mail} title="Your email will appear here">
              Describe the email on the left, choose a tone and an audience, then select Generate
              email.
            </EmptyState>
          )}
        </Panel>
      </div>

      <Disclaimer />

      <RecentList
        items={recent}
        activeId={current?.id ?? null}
        onOpen={open}
        emptyText="Emails you generate are kept here so you can come back to them."
        now={now}
      />
    </div>
  );
}
