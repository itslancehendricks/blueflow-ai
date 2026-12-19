import { z } from "zod";

export const TONES = ["Formal", "Friendly", "Persuasive"] as const;
export const AUDIENCES = ["Client", "Manager", "Team"] as const;
export const PRIORITIES = ["High", "Medium", "Low"] as const;
export const PLAN_MODES = ["daily", "weekly"] as const;

export const toneSchema = z.enum(TONES);
export const audienceSchema = z.enum(AUDIENCES);
export const prioritySchema = z.enum(PRIORITIES);
export const planModeSchema = z.enum(PLAN_MODES);
export const sourceSchema = z.enum(["ai", "demo"]);

export type Tone = z.infer<typeof toneSchema>;
export type Audience = z.infer<typeof audienceSchema>;
export type Priority = z.infer<typeof prioritySchema>;
export type PlanMode = z.infer<typeof planModeSchema>;
export type Source = z.infer<typeof sourceSchema>;

export const emailInputSchema = z.object({
  instructions: z.string(),
  recipient: z.string(),
  tone: toneSchema,
  audience: audienceSchema,
});
export const emailDraftSchema = z.object({ subject: z.string(), body: z.string() });
export type EmailInput = z.infer<typeof emailInputSchema>;
export type EmailDraft = z.infer<typeof emailDraftSchema>;

export const actionItemSchema = z.object({
  task: z.string(),
  owner: z.string(),
  deadline: z.string(),
  urgent: z.boolean(),
});
export const meetingSummarySchema = z.object({
  summary: z.string(),
  decisions: z.array(z.string()),
  actionItems: z.array(actionItemSchema),
});
export type ActionItem = z.infer<typeof actionItemSchema>;
export type MeetingSummary = z.infer<typeof meetingSummarySchema>;

export const planTaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  /** YYYY-MM-DD, or "" when the task has no deadline. */
  deadline: z.string(),
  priority: prioritySchema,
  hours: z.number(),
});
export const planBlockSchema = z.object({
  id: z.string(),
  taskId: z.string(),
  date: z.string(),
  start: z.number(),
  end: z.number(),
  title: z.string(),
  priority: prioritySchema,
  deadline: z.string(),
  note: z.string(),
  atRisk: z.boolean(),
});
export const planSchema = z.object({
  mode: planModeSchema,
  blocks: z.array(planBlockSchema),
  unscheduled: z.array(z.string()),
  tips: z.array(z.string()),
});
export type PlanTask = z.infer<typeof planTaskSchema>;
export type PlanBlock = z.infer<typeof planBlockSchema>;
export type Plan = z.infer<typeof planSchema>;

const activityBase = {
  id: z.string(),
  title: z.string(),
  at: z.string(),
  source: sourceSchema,
};
export const activitySchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("email"),
    ...activityBase,
    input: emailInputSchema,
    output: emailDraftSchema,
  }),
  z.object({
    type: z.literal("meeting"),
    ...activityBase,
    input: z.object({ notes: z.string() }),
    output: meetingSummarySchema,
  }),
  z.object({
    type: z.literal("plan"),
    ...activityBase,
    input: z.object({ tasks: z.array(planTaskSchema), mode: planModeSchema }),
    output: planSchema,
  }),
]);
export type Activity = z.infer<typeof activitySchema>;
export type ActivityType = Activity["type"];
export type ActivityOf<T extends ActivityType> = Extract<Activity, { type: T }>;

export const appStateSchema = z.object({
  prefs: z.object({
    name: z.string(),
    defaultTone: toneSchema,
    defaultAudience: audienceSchema,
    planMode: planModeSchema,
  }),
  stats: z.object({ email: z.number(), meeting: z.number(), plan: z.number() }),
  activity: z.array(activitySchema),
  plannerTasks: z.array(planTaskSchema),
});
export type AppState = z.infer<typeof appStateSchema>;

/** What an AI server function returns: the data, or a message the user can act on. */
export type AiResult<T> = { ok: true; data: T } | { ok: false; error: string };

export async function unwrapAi<T>(call: Promise<AiResult<T>>): Promise<T> {
  let result: AiResult<T>;
  try {
    result = await call;
  } catch {
    throw new Error("Could not reach the AI service. Check your connection, then try again.");
  }
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
