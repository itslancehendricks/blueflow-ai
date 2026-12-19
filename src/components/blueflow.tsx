import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  CalendarClock,
  Check,
  Copy,
  FileText,
  Mail,
  NotebookPen,
  ShieldAlert,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { timeAgo } from "@/lib/dates";
import type { Activity, ActivityType, Source } from "@/lib/types";
import { cn } from "@/lib/utils";

export const TYPE_META: Record<
  ActivityType,
  { label: string; icon: LucideIcon; to: "/email" | "/meetings" | "/planner" }
> = {
  email: { label: "Email", icon: Mail, to: "/email" },
  meeting: { label: "Meeting summary", icon: NotebookPen, to: "/meetings" },
  plan: { label: "Plan", icon: CalendarClock, to: "/planner" },
};

export function PageHeader({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-ocean text-primary-foreground shadow-glow">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-2xl border bg-card p-5 shadow-soft sm:p-6", className)}>
      {children}
    </section>
  );
}

export function SourceBadge({ source }: { source: Source }) {
  return source === "ai" ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-turquoise-soft px-2.5 py-1 text-xs font-semibold text-accent-foreground">
      <Sparkles className="size-3.5" aria-hidden />
      AI-generated
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-2.5 py-1 text-xs font-semibold text-warning">
      <FileText className="size-3.5" aria-hidden />
      Template, not AI-generated
    </span>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex h-full min-h-64 flex-col items-center justify-center rounded-xl border border-dashed bg-muted/40 px-6 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-turquoise-soft text-primary">
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="mt-4 font-display text-base font-semibold text-foreground">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{children}</p>
    </div>
  );
}

export function GeneratingState({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <p className="flex items-center gap-2 text-sm font-medium text-primary">
        <Sparkles className="size-4 animate-pulse" aria-hidden />
        {label}
      </p>
      <Skeleton className="h-9 w-2/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-11/12" />
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
  onTemplate,
  templateLabel,
}: {
  message: string;
  onRetry: () => void;
  onTemplate: () => void;
  templateLabel: string;
}) {
  return (
    <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive-soft p-5">
      <p className="flex items-center gap-2 font-semibold text-destructive">
        <AlertTriangle className="size-4" aria-hidden />
        Nothing was generated
      </p>
      <p className="mt-1 text-sm text-foreground">{message}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={onRetry}>Try again</Button>
        <Button variant="outline" onClick={onTemplate}>
          {templateLabel}
        </Button>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        The template option does not use AI. Its result is labelled as a template.
      </p>
    </div>
  );
}

export function CopyButton({ getText, label = "Copy" }: { getText: () => string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(getText());
      setCopied(true);
      toast.success("Copied to clipboard");
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Copying is blocked in this browser. Select the text and copy it by hand.");
    }
  };
  return (
    <Button variant="outline" size="sm" onClick={copy}>
      {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
      {label}
    </Button>
  );
}

export function Disclaimer({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "flex items-start gap-2 rounded-xl border border-warning/25 bg-warning-soft px-3.5 py-2.5 text-xs leading-relaxed text-foreground",
        className,
      )}
    >
      <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
      <span>
        <strong className="font-semibold">Use AI responsibly.</strong> Check every generated
        result for accuracy before you send or act on it, and do not enter confidential workplace
        information.
      </span>
    </p>
  );
}

export function RecentList<T extends Activity>({
  items,
  activeId,
  onOpen,
  emptyText,
  now,
}: {
  items: T[];
  activeId: string | null;
  onOpen: (item: T) => void;
  emptyText: string;
  now: number;
}) {
  return (
    <Panel>
      <h2 className="text-base font-semibold">Recent work</h2>
      <p className="text-sm text-muted-foreground">Saved in this browser only.</p>
      {items.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed bg-muted/40 px-4 py-6 text-center text-sm text-muted-foreground">
          {emptyText}
        </p>
      ) : (
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onOpen(item)}
                className={cn(
                  "w-full rounded-xl border px-3.5 py-3 text-left transition-colors hover:border-primary/40 hover:bg-accent/50 focus-visible:outline-2 focus-visible:outline-ring",
                  activeId === item.id && "border-primary/50 bg-accent/60",
                )}
              >
                <span className="block truncate text-sm font-semibold text-foreground">
                  {item.title}
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  {timeAgo(item.at, now)} · {item.source === "ai" ? "AI" : "Template"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function ActivityRow({ item, now }: { item: Activity; now: number }) {
  const meta = TYPE_META[item.type];
  return (
    <Link
      to={meta.to}
      className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-accent/50"
    >
      <span className="grid size-9 place-items-center rounded-xl bg-turquoise-soft text-primary">
        <meta.icon className="size-4" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-foreground">{item.title}</span>
        <span className="block text-xs text-muted-foreground">
          {meta.label} · {item.source === "ai" ? "AI" : "Template"}
        </span>
      </span>
      <span className="text-xs text-muted-foreground">{timeAgo(item.at, now)}</span>
    </Link>
  );
}
