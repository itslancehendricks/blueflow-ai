import { createFileRoute } from "@tanstack/react-router";
import { Settings, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Disclaimer, PageHeader, Panel } from "@/components/blueflow";
import { Choice } from "@/components/choice";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { clearWork, setApp, useApp } from "@/lib/store";
import { AUDIENCES, TONES, type AppState } from "@/lib/types";

const DESCRIPTION = "Set your name and default email tone, and manage the work saved in this browser.";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings | Blueflow AI" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Settings | Blueflow AI" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { prefs, activity } = useApp();
  const update = (patch: Partial<AppState["prefs"]>) =>
    setApp((prev) => ({ ...prev, prefs: { ...prev.prefs, ...patch } }));

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Settings}
        title="Settings"
        description="Your preferences are saved in this browser as you change them."
      />

      <Panel className="space-y-6">
        <div className="max-w-sm space-y-2">
          <Label htmlFor="name">Your name</Label>
          <Input
            id="name"
            value={prefs.name}
            onChange={(event) => update({ name: event.target.value })}
            maxLength={120}
            placeholder="Alex Morgan"
          />
          <p className="text-xs text-muted-foreground">Used in the welcome message and to sign your emails.</p>
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium">Default email tone</p>
          <Choice
            label="Default email tone"
            options={TONES}
            value={prefs.defaultTone}
            onChange={(defaultTone) => update({ defaultTone })}
          />
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium">Default email audience</p>
          <Choice
            label="Default email audience"
            options={AUDIENCES}
            value={prefs.defaultAudience}
            onChange={(defaultAudience) => update({ defaultAudience })}
          />
        </div>
      </Panel>

      <Panel>
        <h2 className="text-base font-semibold">Saved work</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {activity.length} recent item{activity.length === 1 ? "" : "s"} saved in this browser.
          Nothing is stored in an account, and clearing your browser data removes it.
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="mt-4">
              <Trash2 aria-hidden />
              Clear saved work and statistics
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Clear saved work?</AlertDialogTitle>
              <AlertDialogDescription>
                This removes your recent emails, summaries, plans, task list and statistics from this
                browser. It cannot be undone. Your name and defaults stay.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep everything</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  clearWork();
                  toast.success("Saved work cleared");
                }}
              >
                Clear saved work
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Panel>

      <Panel>
        <h2 className="text-base font-semibold">How Blueflow uses AI</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          What you type into a tool is sent to an AI model to produce the result. If the AI service
          cannot be reached, you can choose a template or rule-based result instead, and it is
          always labelled "Template, not AI-generated".
        </p>
        <Disclaimer className="mt-4" />
      </Panel>
    </div>
  );
}
