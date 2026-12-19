import { describe, expect, it } from "vitest";
import { assemblePlan, buildSchedule, planDays, prioritise } from "@/lib/planner";
import type { PlanTask } from "@/lib/types";

const TODAY = "2026-12-21"; // a Monday
const task = (id: string, priority: PlanTask["priority"], deadline: string, hours = 1): PlanTask => ({
  id,
  title: id,
  priority,
  deadline,
  hours,
});

describe("task planner", () => {
  it("puts work due today or tomorrow first, then priority, then nearest deadline", () => {
    const order = prioritise(
      [
        task("high-fri", "High", "2026-12-25"),
        task("medium-none", "Medium", ""),
        task("low-today", "Low", TODAY),
        task("high-wed", "High", "2026-12-23"),
      ],
      TODAY,
    ).map((t) => t.id);
    expect(order).toEqual(["low-today", "high-wed", "high-fri", "medium-none"]);
  });

  it("keeps the lunch break free and working hours to 09:00-17:00", () => {
    const { blocks } = buildSchedule([task("report", "High", "", 4)], "daily", TODAY);
    expect(blocks.map((b) => [b.start, b.end])).toEqual([
      [540, 750],
      [810, 840],
    ]);
  });

  it("lists what does not fit in a daily plan instead of scheduling it", () => {
    const { blocks, unscheduled } = buildSchedule(
      [task("a", "High", "", 7), task("b", "Low", "", 2)],
      "daily",
      TODAY,
    );
    expect(blocks.every((b) => b.taskId === "a")).toBe(true);
    expect(unscheduled).toEqual(["b"]);
  });

  it("flags a task that lands after its deadline", () => {
    const { blocks } = buildSchedule(
      [task("a", "High", TODAY, 7), task("b", "High", TODAY, 2)],
      "weekly",
      TODAY,
    );
    const b = blocks.find((block) => block.taskId === "b");
    expect(b?.date).toBe("2026-12-22");
    expect(b?.atRisk).toBe(true);
    expect(blocks.find((block) => block.taskId === "a")?.atRisk).toBe(false);
  });

  it("plans a week over five working days, skipping the weekend", () => {
    expect(planDays("2026-12-24", "weekly")).toEqual([
      "2026-12-24",
      "2026-12-25",
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
    ]);
  });

  it("follows the AI order and still schedules a task the AI left out", () => {
    const plan = assemblePlan([task("a", "Low", ""), task("b", "High", "")], "daily", TODAY, {
      order: [{ id: "a", note: "Quick win" }],
      tips: ["tip"],
    });
    expect(plan.blocks.map((b) => b.taskId)).toEqual(["a", "b"]);
    expect(plan.blocks[0]?.note).toBe("Quick win");
  });
});
