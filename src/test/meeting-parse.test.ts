import { describe, expect, it } from "vitest";
import { extractMeeting } from "@/lib/meeting-parse";

describe("rule-based meeting extraction", () => {
  const result = extractMeeting(
    [
      "Sign-up completion dropped to 58%.",
      "We agreed to move the launch to 16 March.",
      "Priya will send the revised budget to finance by Friday.",
      "Tom needs to fix the login bug ASAP.",
    ].join("\n"),
  );

  it("separates decisions from action items", () => {
    expect(result.decisions).toEqual(["We agreed to move the launch to 16 March"]);
    expect(result.actionItems).toHaveLength(2);
  });

  it("finds the responsible person and the deadline", () => {
    expect(result.actionItems[0]).toEqual({
      task: "Send the revised budget to finance by Friday",
      owner: "Priya",
      deadline: "Friday",
      urgent: false,
    });
  });

  it("marks ASAP work as urgent", () => {
    expect(result.actionItems[1]).toMatchObject({ owner: "Tom", urgent: true });
  });
});
