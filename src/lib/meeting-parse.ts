import type { ActionItem, MeetingSummary } from "./types";

const NOT_PEOPLE = new Set([
  "We", "The", "It", "This", "That", "They", "There", "Everyone", "Someone", "Team", "All", "Next",
  "Action", "Decision", "Agreed", "Our", "He", "She", "I", "You", "Then", "Also", "Need", "Plan",
]);
const DECISION = /\b(decided|agreed|approved|decision|signed off|confirmed|chose|going with|go with|settled on)\b/i;
const OWNER =
  /^([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\s+(?:will|to|needs? to|should|must|is going to|has to|agreed to|is responsible for)\s+(.+)$/;
const ASSIGNED = /\b(?:assigned to|owner:|owned by)\s*([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)/;
const ACTION_HINT = /\b(action item|todo|to-do|follow up|follow-up|needs? to|must|will)\b/i;
const MONTH = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*";
const DEADLINE = new RegExp(
  `\\b(?:by|before|due|until|no later than)\\s+((?:end of (?:day|week|month))|eod|today|tonight|tomorrow|(?:next |this )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|month)|${MONTH}\\s+\\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}(?:st|nd|rd|th)?\\s+${MONTH}|\\d{1,2}[/.-]\\d{1,2}(?:[/.-]\\d{2,4})?)`,
  "i",
);
const URGENT = /\b(asap|urgent|urgently|immediately|today|tonight|tomorrow|eod|end of day)\b/i;

function sentences(notes: string): string[] {
  return notes
    .split(/\n+|(?<=[.!?])\s+(?=[A-Z0-9"'(-])/)
    .map((s) => s.replace(/^[\s\-*•\d.)]+(?=[A-Za-z"'(])/, "").trim())
    .filter((s) => s.length > 3);
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function stripEnd(text: string): string {
  return text.replace(/[.!;,\s]+$/, "");
}

/**
 * Rule-based extraction used in demo mode. It only rearranges what the notes say:
 * it finds sentences that look like decisions or assignments, and never invents content.
 */
export function extractMeeting(notes: string): MeetingSummary {
  const lines = sentences(notes);
  const decisions: string[] = [];
  const actionItems: ActionItem[] = [];
  const context: string[] = [];

  for (const line of lines) {
    const ownerMatch = OWNER.exec(line);
    const owner = ownerMatch?.[1];
    const assigned = ASSIGNED.exec(line)?.[1];
    const deadlineMatch = DEADLINE.exec(line)?.[1];
    const urgentWord = URGENT.exec(line)?.[1];
    const deadline = deadlineMatch ?? (urgentWord && /asap|today|tonight|tomorrow|eod|end of day/i.test(urgentWord) ? urgentWord : "");
    const urgent = urgentWord !== undefined;

    if (owner && !NOT_PEOPLE.has(owner.split(" ")[0] ?? "")) {
      actionItems.push({
        task: capitalise(stripEnd(ownerMatch?.[2] ?? line)),
        owner,
        deadline: deadline ? capitalise(deadline) : "No date given",
        urgent,
      });
    } else if (DECISION.test(line)) {
      decisions.push(stripEnd(line));
    } else if (assigned || (ACTION_HINT.test(line) && deadline !== "")) {
      actionItems.push({
        task: capitalise(stripEnd(line)),
        owner: assigned ?? "Unassigned",
        deadline: deadline ? capitalise(deadline) : "No date given",
        urgent,
      });
    } else {
      context.push(line);
    }
  }

  const lead = (context.length > 0 ? context : lines).slice(0, 3).join(" ");
  const summary = [
    lead,
    `The notes contain ${decisions.length} decision${decisions.length === 1 ? "" : "s"} and ${actionItems.length} action item${actionItems.length === 1 ? "" : "s"}.`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return { summary, decisions, actionItems };
}

export const SAMPLE_NOTES = `Weekly product sync, attendees: Priya, Tom, Elena, Marcus.

We reviewed the onboarding redesign. Sign-up completion dropped from 64% to 58% after the last release, mostly on the company details step.
We agreed to remove the company size field and make the phone number optional.
Tom will ship the shorter sign-up form by Thursday.
Elena needs to send the updated pricing page copy to legal ASAP.
Marcus raised that the enterprise pilot with Northwind is waiting on a security questionnaire.
Priya will complete the Northwind security questionnaire by tomorrow.
We decided to move the mobile app beta from 2 March to 16 March so QA has two full weeks.
Marcus to book a retro with the support team by next Wednesday.
Open question: whether to keep the annual discount at 20%. No decision yet.`;
