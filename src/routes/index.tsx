import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarClock, Clock, Inbox, Mail, NotebookPen } from "lucide-react";
import { ActivityRow, Disclaimer, Panel } from "@/components/blueflow";
import { MINUTES_SAVED, useApp, useHydrated } from "@/lib/store";

const DESCRIPTION =
  "Your Blueflow AI dashboard: draft emails, summarise meetings and plan your week from one place.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard | Blueflow AI" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Dashboard | Blueflow AI" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

const FEATURES = [
  {
    to: "/email",
    icon: Mail,
    title: "Smart Email Generator",
    text: "Turn a few instructions into a ready-to-send email in the tone you need.",
    action: "Write an email",
  },
  {
    to: "/meetings",
    icon: NotebookPen,
    title: "Meeting Notes Summarizer",
    text: "Paste long notes and get decisions, action items, owners and deadlines.",
    action: "Summarise notes",
  },
  {
    to: "/planner",
    icon: CalendarClock,
    title: "AI Task Planner",
    text: "List your tasks and get a prioritised daily or weekly schedule.",
    action: "Plan my work",
  },
] as const;

function formatMinutes(total: number): string {
  if (total < 60) return `${total} min`;
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  return mins === 0 ? `${hours} h` : `${hours} h ${mins} min`;
}

function Dashboard() {
  const { prefs, stats, activity } = useApp();
  const hydrated = useHydrated();
  const [now] = useState(() => Date.now());

  const hour = new Date(now).getHours();
  const greeting = !hydrated
    ? "Welcome"
    : hour < 12
      ? "Good morning"
      : hour < 18
        ? "Good afternoon"
        : "Good evening";
  const today = hydrated
    ? new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(now)
    : "";
  const saved =
    stats.email * MINUTES_SAVED.email +
    stats.meeting * MINUTES_SAVED.meeting +
    stats.plan * MINUTES_SAVED.plan;

  const statCards = [
    { label: "Emails drafted", value: String(stats.email), icon: Mail },
    { label: "Meetings summarised", value: String(stats.meeting), icon: NotebookPen },
    { label: "Plans created", value: String(stats.plan), icon: CalendarClock },
    { label: "Estimated time saved", value: formatMinutes(saved), icon: Clock },
  ];

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-ocean px-6 py-8 text-primary-foreground shadow-glow sm:px-10 sm:py-10">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-primary-glow/30 blur-3xl"
        />
        <p className="relative text-sm font-medium text-primary-foreground/75">{today || "\u00a0"}</p>
        <h1 className="relative mt-1 text-3xl font-semibold sm:text-4xl">
          {greeting}
          {prefs.name.trim() ? `, ${prefs.name.trim()}` : ""}
        </h1>
        <p className="relative mt-2 max-w-xl text-sm text-primary-foreground/85 sm:text-base">
          Hand the routine writing, note-taking and scheduling to Blueflow, and keep your time for
          the work that needs you.
        </p>
        {hydrated && !prefs.name.trim() ? (
          <Link
            to="/settings"
            className="relative mt-5 inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/15 px-4 py-2 text-sm font-semibold backdrop-blur-sm transition-colors hover:bg-primary-foreground/25"
          >
            Add your name <ArrowRight className="size-4" aria-hidden />
          </Link>
        ) : null}
      </section>

      <section aria-labelledby="quick-access">
        <h2 id="quick-access" className="mb-3 text-lg font-semibold">
          Quick access
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <Link
              key={feature.to}
              to={feature.to}
              className="group flex flex-col rounded-2xl border bg-card p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/40"
            >
              <span className="grid size-11 place-items-center rounded-2xl bg-turquoise-soft text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <feature.icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 text-base font-semibold">{feature.title}</h3>
              <p className="mt-1 flex-1 text-sm text-muted-foreground">{feature.text}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                {feature.action}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="stats">
        <h2 id="stats" className="mb-3 text-lg font-semibold">
          Your productivity
        </h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {statCards.map((stat) => (
            <div key={stat.label} className="rounded-2xl border bg-card p-4 shadow-soft sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground sm:text-sm">{stat.label}</p>
                <stat.icon className="size-4 shrink-0 text-turquoise" aria-hidden />
              </div>
              <p className="mt-2 font-display text-2xl font-semibold text-foreground sm:text-3xl">
                {stat.value}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Time saved is an estimate: {MINUTES_SAVED.email} min per email, {MINUTES_SAVED.meeting} min
          per meeting summary and {MINUTES_SAVED.plan} min per plan.
        </p>
      </section>

      <Panel>
        <h2 className="text-lg font-semibold">Recent activity</h2>
        {activity.length === 0 ? (
          <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed bg-muted/40 px-6 py-10 text-center">
            <Inbox className="size-6 text-muted-foreground" aria-hidden />
            <p className="mt-3 text-sm font-semibold">Nothing here yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Emails, summaries and plans you create will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-3 divide-y">
            {activity.slice(0, 6).map((item) => (
              <ActivityRow key={item.id} item={item} now={now} />
            ))}
          </div>
        )}
      </Panel>

      <Disclaimer />
    </div>
  );
}
