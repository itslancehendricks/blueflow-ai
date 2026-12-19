import type { Audience, EmailDraft, EmailInput, Tone } from "./types";

function pick<T>(items: readonly [T, ...T[]], variant: number): T {
  return items[variant % items.length] ?? items[0];
}

function topicOf(instructions: string): string {
  const firstSentence = instructions.split(/(?<=[.!?])\s|\n/)[0] ?? instructions;
  const about = /\b(?:about|regarding|re:|concerning|on the topic of)\s+(.+)/i.exec(firstSentence)?.[1];
  const words = (about ?? firstSentence).replace(/[.!?]+$/, "").trim().split(/\s+/).slice(0, 9);
  const text = words.join(" ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function points(instructions: string): string[] {
  return instructions
    .split(/\n+|(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map((s) => (/[.!?]$/.test(s) ? s : `${s}.`))
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1));
}

const GREETING: Record<Tone, Record<Audience, string>> = {
  Formal: { Client: "Dear {name},", Manager: "Dear {name},", Team: "Dear team," },
  Friendly: { Client: "Hi {name},", Manager: "Hi {name},", Team: "Hi everyone," },
  Persuasive: { Client: "Hello {name},", Manager: "Hi {name},", Team: "Hi team," },
};
const PLACEHOLDER: Record<Audience, string> = {
  Client: "[Client name]",
  Manager: "[Manager name]",
  Team: "team",
};

const OPENERS: Record<Tone, readonly [string, ...string[]]> = {
  Formal: [
    "I am writing with regard to the following.",
    "Please find the details of my request below.",
    "I would like to bring the following to your attention.",
  ],
  Friendly: [
    "Hope your week is going well. A quick note from me:",
    "Thanks for your time on this. Here is where things stand:",
    "Just a short update from my side:",
  ],
  Persuasive: [
    "I'd like to propose something I believe is worth your attention:",
    "There is a clear opportunity here, and I want to make the case for it:",
    "Here is what I recommend, and why it matters now:",
  ],
};
const CLOSERS: Record<Tone, Record<Audience, readonly [string, ...string[]]>> = {
  Formal: {
    Client: ["Please let me know if you require any further information.", "I would be glad to discuss this at a time that suits you."],
    Manager: ["I would appreciate your guidance on how you would like to proceed.", "Please let me know if you would like further detail."],
    Team: ["Please reply with any questions or concerns.", "Thank you for your attention to this."],
  },
  Friendly: {
    Client: ["Happy to jump on a quick call if that's easier.", "Let me know what you think, no rush."],
    Manager: ["Let me know if you'd like me to handle any of this differently.", "Happy to talk it through whenever suits."],
    Team: ["Shout if anything is unclear.", "Thanks, all. Questions welcome."],
  },
  Persuasive: {
    Client: ["Could we confirm this by the end of the week so you get the full benefit?", "I'm confident this is the right step. Can I book 15 minutes to agree the details?"],
    Manager: ["With your approval I can start straight away. Could you confirm this week?", "I'd value your go-ahead so we don't lose momentum."],
    Team: ["If we each commit to this now, we will all feel the difference. Can I count on you?", "Let's make this happen together. Reply with a yes and I'll set it up."],
  },
};
const SIGN_OFF: Record<Tone, string> = {
  Formal: "Kind regards,",
  Friendly: "Best,",
  Persuasive: "Many thanks,",
};
const SUBJECT_PREFIX: Record<Tone, readonly [string, ...string[]]> = {
  Formal: ["", "Regarding: ", "Request: "],
  Friendly: ["", "Quick note: ", "Update: "],
  Persuasive: ["", "Proposal: ", "Worth a look: "],
};

/**
 * Template used in demo mode. It arranges the user's own points with a greeting,
 * opener and closing that match the tone and audience. It is not AI and does not rewrite.
 */
export function templateEmail(input: EmailInput, senderName: string, variant: number): EmailDraft {
  const name = input.recipient.trim() || PLACEHOLDER[input.audience];
  const greeting = GREETING[input.tone][input.audience].replace("{name}", name);
  const body = [
    greeting,
    pick(OPENERS[input.tone], variant),
    points(input.instructions).join("\n"),
    pick(CLOSERS[input.tone][input.audience], variant),
    `${SIGN_OFF[input.tone]}\n${senderName.trim() || "[Your name]"}`,
  ].join("\n\n");
  return {
    subject: `${pick(SUBJECT_PREFIX[input.tone], variant)}${topicOf(input.instructions)}`,
    body,
  };
}
