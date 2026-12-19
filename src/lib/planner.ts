import { addDays, daysBetween, weekday } from "./dates";
import type { Plan, PlanBlock, PlanMode, PlanTask, Priority } from "./types";

const RANK: Record<Priority, number> = { High: 0, Medium: 1, Low: 2 };
/** Working day: 09:00-12:30 and 13:30-17:00, in minutes from midnight. */
const SLOTS = [
  [540, 750],
  [810, 1020],
] as const;
export const DAILY_CAPACITY_HOURS = 7;

function daysLeft(task: PlanTask, today: string): number {
  return task.deadline === "" ? Number.POSITIVE_INFINITY : daysBetween(today, task.deadline);
}

/** Order of work: anything due today or tomorrow (or overdue) first, then by priority, then by nearest deadline. */
export function prioritise(tasks: PlanTask[], today: string): PlanTask[] {
  return [...tasks].sort((a, b) => {
    const da = daysLeft(a, today);
    const db = daysLeft(b, today);
    const soonA = da <= 1 ? 0 : 1;
    const soonB = db <= 1 ? 0 : 1;
    if (soonA !== soonB) return soonA - soonB;
    if (RANK[a.priority] !== RANK[b.priority]) return RANK[a.priority] - RANK[b.priority];
    if (da !== db) return da < db ? -1 : 1;
    return 0;
  });
}

/** Daily plans cover today; weekly plans cover the next five working days, starting today. */
export function planDays(today: string, mode: PlanMode): string[] {
  if (mode === "daily") return [today];
  const days: string[] = [];
  let day = today;
  while (days.length < 5) {
    const wd = weekday(day);
    if (wd !== 0 && wd !== 6) days.push(day);
    day = addDays(day, 1);
  }
  return days;
}

export function deadlineNote(task: PlanTask, today: string): string {
  if (task.deadline === "") return "No deadline";
  const left = daysBetween(today, task.deadline);
  if (left < 0) return `Overdue by ${-left} day${left === -1 ? "" : "s"}`;
  if (left === 0) return "Due today";
  if (left === 1) return "Due tomorrow";
  return `Due in ${left} days`;
}

/** Places tasks, in the order given, into the working hours of the plan's days. */
export function buildSchedule(
  ordered: PlanTask[],
  mode: PlanMode,
  today: string,
  notes: Record<string, string> = {},
): { blocks: PlanBlock[]; unscheduled: string[] } {
  const slots = planDays(today, mode).flatMap((date) =>
    SLOTS.map(([start, end]) => ({ date, start, end })),
  );
  const blocks: PlanBlock[] = [];
  const unscheduled: string[] = [];
  let index = 0;
  let cursor = slots[0]?.start ?? 0;

  for (const task of ordered) {
    let remaining = Math.max(15, Math.round(task.hours * 60));
    let placed = 0;
    while (remaining > 0) {
      const slot = slots[index];
      if (!slot) break;
      const take = Math.min(remaining, slot.end - cursor);
      if (take > 0) {
        blocks.push({
          id: `${task.id}-${blocks.length}`,
          taskId: task.id,
          date: slot.date,
          start: cursor,
          end: cursor + take,
          title: placed > 0 ? `${task.title} (continued)` : task.title,
          priority: task.priority,
          deadline: task.deadline,
          note: notes[task.id] ?? deadlineNote(task, today),
          atRisk: task.deadline !== "" && slot.date > task.deadline,
        });
        cursor += take;
        remaining -= take;
        placed += take;
      }
      if (cursor >= slot.end) {
        index += 1;
        cursor = slots[index]?.start ?? 0;
      }
    }
    if (remaining > 0) {
      unscheduled.push(placed > 0 ? `${task.title} (${remaining} min still to place)` : task.title);
    }
  }
  return { blocks, unscheduled };
}

/** Rule-based time-management suggestions, used when no AI is available. */
export function ruleBasedTips(
  tasks: PlanTask[],
  blocks: PlanBlock[],
  unscheduled: string[],
  mode: PlanMode,
): string[] {
  const tips: string[] = [];
  const total = tasks.reduce((sum, t) => sum + t.hours, 0);
  const capacity = DAILY_CAPACITY_HOURS * (mode === "daily" ? 1 : 5);
  if (unscheduled.length > 0) {
    tips.push(
      `You have ${total} h of work for ${capacity} h of focus time. Move or delegate: ${unscheduled.join("; ")}.`,
    );
  }
  const late = [...new Set(blocks.filter((b) => b.atRisk).map((b) => b.title.replace(" (continued)", "")))];
  if (late.length > 0) {
    tips.push(`${late.join(", ")} finish${late.length === 1 ? "es" : ""} after the deadline. Renegotiate the date or cut the scope today.`);
  }
  const high = tasks.filter((t) => t.priority === "High");
  if (tasks.length >= 3 && high.length > tasks.length / 2) {
    tips.push(`${high.length} of ${tasks.length} tasks are marked High. Pick the one that matters most and downgrade the rest.`);
  }
  const long = tasks.find((t) => t.hours >= 3);
  if (long) {
    tips.push(`Split "${long.title}" (${long.hours} h) into 90-minute blocks with a short break between them.`);
  }
  const first = blocks[0];
  if (first) {
    tips.push(`Start with "${first.title}" at 09:00 before opening email or chat.`);
  }
  if (tasks.some((t) => t.deadline === "")) {
    tips.push("Give the tasks without a deadline a date, so they are not pushed back forever.");
  }
  return tips;
}

export type PlanAdvice = { order: { id: string; note: string }[]; tips: string[] };

/**
 * Builds the full plan. With AI advice, tasks follow the AI's order (any task it left out
 * is added in the rule-based order); without it, order and tips come from the rules above.
 */
export function assemblePlan(
  tasks: PlanTask[],
  mode: PlanMode,
  today: string,
  advice: PlanAdvice | null,
): Plan {
  const fallback = prioritise(tasks, today);
  if (!advice) {
    const { blocks, unscheduled } = buildSchedule(fallback, mode, today);
    return { mode, blocks, unscheduled, tips: ruleBasedTips(tasks, blocks, unscheduled, mode) };
  }
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const ordered: PlanTask[] = [];
  const notes: Record<string, string> = {};
  for (const item of advice.order) {
    const task = byId.get(item.id);
    if (task && !ordered.includes(task)) {
      ordered.push(task);
      if (item.note.trim()) notes[task.id] = item.note.trim();
    }
  }
  for (const task of fallback) if (!ordered.includes(task)) ordered.push(task);
  const { blocks, unscheduled } = buildSchedule(ordered, mode, today, notes);
  return { mode, blocks, unscheduled, tips: advice.tips };
}
